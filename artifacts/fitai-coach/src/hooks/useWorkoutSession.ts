import { useCallback, useEffect, useRef, useState } from "react";
import {
  PoseLandmarker,
  FilesetResolver,
  DrawingUtils,
} from "@mediapipe/tasks-vision";
import type { PoseLandmarkerResult } from "@mediapipe/tasks-vision";
import type { ExerciseDetector, WorkoutConfig } from "@/exercises/types";
import { createDetector } from "@/exercises/registry";

const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

/** Throttle React state updates to ~15 Hz for smooth UI without over-rendering */
const STATE_UPDATE_INTERVAL_MS = 66;

export interface WorkoutDisplayState {
  fps: number;
  isDetecting: boolean;
  exerciseState: string;
  repCount: number;
  lastRepAccuracy: number;
  averageAccuracy: number;
  feedback: string[];
  elapsedSeconds: number;
  isComplete: boolean;
}

const INITIAL_DISPLAY: WorkoutDisplayState = {
  fps: 0,
  isDetecting: false,
  exerciseState: "Position yourself",
  repCount: 0,
  lastRepAccuracy: 0,
  averageAccuracy: 0,
  feedback: [],
  elapsedSeconds: 0,
  isComplete: false,
};

export interface UseWorkoutSessionReturn {
  // Model
  isModelLoading: boolean;
  modelError: string | null;
  // Camera
  isCameraLoading: boolean;
  cameraError: string | null;
  cameraActive: boolean;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  // Workout display (throttled ~15 Hz)
  display: WorkoutDisplayState;
  // Controls
  resetWorkout: () => void;
}

/**
 * Unified hook for a live workout session.
 *
 * Manages:
 * - MediaPipe model lifecycle (load once, GPU→CPU fallback)
 * - Webcam stream lifecycle (guaranteed teardown on unmount)
 * - Single RAF loop: detect → draw skeleton → run exercise detector → throttled setState
 * - Timer, completion logic, and rep counting
 */
export function useWorkoutSession(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  config: WorkoutConfig,
): UseWorkoutSessionReturn {
  // ── Model ────────────────────────────────────────────────────────────────
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [modelError, setModelError] = useState<string | null>(null);

  // ── Camera ───────────────────────────────────────────────────────────────
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // ── Display (throttled) ──────────────────────────────────────────────────
  const [display, setDisplay] = useState<WorkoutDisplayState>(INITIAL_DISPLAY);

  // ── Refs (RAF loop — never cause re-renders) ─────────────────────────────
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const detectorRef = useRef<ExerciseDetector | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const startTimeRef = useRef<number | null>(null);
  const lastUpdateRef = useRef(0);
  const isCompleteRef = useRef(false);
  const fpsRef = useRef({ frames: 0, last: performance.now(), current: 0 });
  // Guard refs for idempotent camera management
  const cameraLoadingRef = useRef(false);
  const cameraActiveRef = useRef(false);

  // Keep config accessible inside the RAF callback without stale closure
  const configRef = useRef(config);
  useEffect(() => { configRef.current = config; }, [config]);

  // ── Create / recreate detector when exercise changes ─────────────────────
  useEffect(() => {
    const det = createDetector(config.exerciseId);
    detectorRef.current = det;
    isCompleteRef.current = false;
    setDisplay(INITIAL_DISPLAY);
  }, [config.exerciseId]);

  // ── Load MediaPipe model ─────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setIsModelLoading(true);
    setModelError(null);

    async function tryCreate(delegate: "GPU" | "CPU") {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      return PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputSegmentationMasks: false,
      });
    }

    (async () => {
      try {
        const lm = await tryCreate("GPU");
        if (!cancelled) landmarkerRef.current = lm;
        else lm.close();
      } catch {
        try {
          const lm = await tryCreate("CPU");
          if (!cancelled) landmarkerRef.current = lm;
          else lm.close();
        } catch (err) {
          if (!cancelled)
            setModelError(err instanceof Error ? err.message : "Model failed to load");
        }
      } finally {
        if (!cancelled) setIsModelLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // ── RAF detection + drawing + exercise processing loop ───────────────────
  const runFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    const detector = detectorRef.current;

    if (!video || !canvas || !landmarker || !detector || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }

    // Skip duplicate frames
    if (video.currentTime === lastVideoTimeRef.current) {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }
    lastVideoTimeRef.current = video.currentTime;

    const now = performance.now();

    // FPS
    fpsRef.current.frames++;
    if (now - fpsRef.current.last >= 1000) {
      fpsRef.current.current = fpsRef.current.frames;
      fpsRef.current = { frames: 0, last: now, current: fpsRef.current.current };
    }

    // Sync canvas to video dimensions
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) { rafRef.current = requestAnimationFrame(runFrame); return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Run pose detection
    let result: PoseLandmarkerResult;
    try {
      result = landmarker.detectForVideo(video, now);
    } catch {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }

    let frameResult = null;
    let isDetecting = false;

    if (result.landmarks.length > 0 && !isCompleteRef.current) {
      const pose = result.landmarks[0];
      isDetecting = true;

      // Draw skeleton
      const du = new DrawingUtils(ctx);
      du.drawConnectors(pose, PoseLandmarker.POSE_CONNECTIONS, {
        color: "#10b981",
        lineWidth: 2,
      });
      du.drawLandmarks(pose, {
        color: "#ffffff",
        fillColor: "#10b981",
        radius: 4,
        lineWidth: 1,
      });

      // Process exercise
      frameResult = detector.processFrame(pose);

      // Check completion
      const cfg = configRef.current;
      if (!isCompleteRef.current) {
        if (cfg.mode === "reps" && frameResult.repCount >= cfg.targetReps) {
          isCompleteRef.current = true;
        } else if (cfg.mode === "timer") {
          const elapsed = startTimeRef.current
            ? (now - startTimeRef.current) / 1000
            : 0;
          if (elapsed >= cfg.duration) isCompleteRef.current = true;
        }
      }
    }

    // Throttled React state update (~15 Hz)
    if (now - lastUpdateRef.current >= STATE_UPDATE_INTERVAL_MS) {
      lastUpdateRef.current = now;
      const elapsed = startTimeRef.current
        ? (now - startTimeRef.current) / 1000
        : 0;

      setDisplay({
        fps: fpsRef.current.current,
        isDetecting,
        exerciseState: frameResult?.state ?? "Position yourself",
        repCount: frameResult?.repCount ?? detector.repCount,
        lastRepAccuracy: frameResult?.lastRepAccuracy ?? 0,
        averageAccuracy: frameResult?.averageAccuracy ?? detector.averageAccuracy,
        feedback: frameResult?.feedback ?? [],
        elapsedSeconds: elapsed,
        isComplete: isCompleteRef.current,
      });
    }

    rafRef.current = requestAnimationFrame(runFrame);
  }, [videoRef, canvasRef]);

  // ── Camera management ────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    // Idempotent guard — bail if already active or mid-start
    if (cameraActiveRef.current || cameraLoadingRef.current) return;
    // Stop any lingering stream before acquiring a new one
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    // Cancel any stale RAF chain
    if (rafRef.current != null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }

    cameraLoadingRef.current = true;
    setIsCameraLoading(true);
    setCameraError(null);
    let ms: MediaStream | null = null;
    try {
      ms = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = ms;
        await videoRef.current.play();
      }
      streamRef.current = ms;
      cameraActiveRef.current = true;
      setCameraActive(true);
      startTimeRef.current = performance.now();
      // Start exactly one RAF chain
      rafRef.current = requestAnimationFrame(runFrame);
    } catch (err) {
      if (ms) ms.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
      streamRef.current = null;
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera permission denied."
          : err instanceof Error ? err.message : "Failed to access camera.";
      setCameraError(msg);
    } finally {
      cameraLoadingRef.current = false;
      setIsCameraLoading(false);
    }
  }, [videoRef, runFrame]);

  const stopCamera = useCallback(() => {
    if (rafRef.current != null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    cameraActiveRef.current = false;
    cameraLoadingRef.current = false;
    setCameraActive(false);
    startTimeRef.current = null;
  }, [videoRef, canvasRef]);

  const resetWorkout = useCallback(() => {
    detectorRef.current?.reset();
    isCompleteRef.current = false;
    startTimeRef.current = cameraActive ? performance.now() : null;
    setDisplay(INITIAL_DISPLAY);
  }, [cameraActive]);

  // ── Guaranteed teardown on unmount ───────────────────────────────────────
  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      landmarkerRef.current?.close();
    };
  }, []);

  return {
    isModelLoading,
    modelError,
    isCameraLoading,
    cameraError,
    cameraActive,
    startCamera,
    stopCamera,
    display,
    resetWorkout,
  };
}
