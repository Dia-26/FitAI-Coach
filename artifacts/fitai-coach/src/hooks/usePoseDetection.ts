import { useCallback, useEffect, useRef, useState } from "react";
import {
  PoseLandmarker,
  FilesetResolver,
  DrawingUtils,
} from "@mediapipe/tasks-vision";
import type {
  NormalizedLandmark,
  PoseLandmarkerResult,
} from "@mediapipe/tasks-vision";

const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export interface PoseDetectionState {
  /** Normalized landmarks for the detected pose (null if no pose) */
  landmarks: NormalizedLandmark[] | null;
  /** Whether the ML model is still downloading/initialising */
  isModelLoading: boolean;
  /** Whether a pose is actively being tracked in the current frame */
  isDetecting: boolean;
  /** Frames per second of the detection loop */
  fps: number;
  /** Non-null if the model failed to load */
  modelError: string | null;
}

/**
 * Loads MediaPipe PoseLandmarker and runs it in a requestAnimationFrame loop
 * when `enabled` is true.  Draws the skeleton overlay directly onto the canvas.
 *
 * @param videoRef - ref to the <video> element with the camera feed
 * @param canvasRef - ref to the <canvas> element overlaid on the video
 * @param enabled - start / stop the detection loop
 */
export function usePoseDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  enabled: boolean,
): PoseDetectionState {
  const [landmarks, setLandmarks] = useState<NormalizedLandmark[] | null>(null);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);
  const [fps, setFps] = useState(0);
  const [modelError, setModelError] = useState<string | null>(null);

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const fpsRef = useRef({ frames: 0, last: performance.now() });

  // ── Load the model once ──────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function initModel() {
      setIsModelLoading(true);
      setModelError(null);

      const tryCreate = async (delegate: "GPU" | "CPU") => {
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
      };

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
          if (!cancelled) {
            setModelError(
              err instanceof Error ? err.message : "Failed to load pose model",
            );
          }
        }
      } finally {
        if (!cancelled) setIsModelLoading(false);
      }
    }

    initModel();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Detection + drawing loop ─────────────────────────────────────────────
  const runFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !canvas || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }

    // ── FPS counter ──
    const now = performance.now();
    fpsRef.current.frames++;
    if (now - fpsRef.current.last >= 1000) {
      setFps(fpsRef.current.frames);
      fpsRef.current = { frames: 0, last: now };
    }

    // ── Skip duplicate frames ──
    if (video.currentTime === lastVideoTimeRef.current) {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }
    lastVideoTimeRef.current = video.currentTime;

    // ── Sync canvas dimensions ──
    if (
      canvas.width !== video.videoWidth ||
      canvas.height !== video.videoHeight
    ) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let result: PoseLandmarkerResult;
    try {
      result = landmarker.detectForVideo(video, now);
    } catch {
      rafRef.current = requestAnimationFrame(runFrame);
      return;
    }

    if (result.landmarks.length > 0) {
      const pose = result.landmarks[0];
      setLandmarks(pose);
      setIsDetecting(true);

      const du = new DrawingUtils(ctx);

      // Draw skeleton connections
      du.drawConnectors(pose, PoseLandmarker.POSE_CONNECTIONS, {
        color: "#10b981", // emerald-500
        lineWidth: 2,
      });

      // Draw landmark dots
      du.drawLandmarks(pose, {
        color: "#ffffff",
        fillColor: "#10b981",
        radius: (lm) => {
          // Make hand/foot landmarks smaller
          const i = pose.indexOf(lm);
          return i >= 17 && i <= 22 ? 2 : 4;
        },
        lineWidth: 1,
      });
    } else {
      setLandmarks(null);
      setIsDetecting(false);
    }

    rafRef.current = requestAnimationFrame(runFrame);
  }, [videoRef, canvasRef]);

  // ── Start / stop based on `enabled` ─────────────────────────────────────
  useEffect(() => {
    if (!enabled) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      setLandmarks(null);
      setIsDetecting(false);
      setFps(0);
      // Clear the canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }
    rafRef.current = requestAnimationFrame(runFrame);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled, runFrame, canvasRef]);

  // ── Cleanup on unmount ───────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      landmarkerRef.current?.close();
    };
  }, []);

  return { landmarks, isModelLoading, isDetecting, fps, modelError };
}
