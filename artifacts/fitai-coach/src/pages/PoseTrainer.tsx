import { useRef, useState, useEffect } from "react";
import { useCamera } from "@/hooks/useCamera";
import { usePoseDetection } from "@/hooks/usePoseDetection";
import { CameraFeed } from "@/components/pose/CameraFeed";
import { SkeletonOverlay } from "@/components/pose/SkeletonOverlay";
import { JointAnglesPanel } from "@/components/pose/JointAngles";
import { LandmarkDebugPanel } from "@/components/pose/LandmarkDebugPanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Camera,
  CameraOff,
  Loader2,
  Activity,
  AlertCircle,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Status badge shown over the camera feed */
function StatusBadge({
  isModelLoading,
  isDetecting,
  cameraActive,
  fps,
}: {
  isModelLoading: boolean;
  isDetecting: boolean;
  cameraActive: boolean;
  fps: number;
}) {
  if (!cameraActive) return null;

  if (isModelLoading) {
    return (
      <Badge
        variant="secondary"
        className="absolute top-3 left-3 gap-1.5 bg-black/70 text-white border-0 backdrop-blur-sm"
      >
        <Loader2 className="w-3 h-3 animate-spin" />
        Loading model…
      </Badge>
    );
  }

  return (
    <div className="absolute top-3 left-3 flex items-center gap-2">
      <Badge
        className={cn(
          "gap-1.5 border-0 backdrop-blur-sm text-white",
          isDetecting
            ? "bg-emerald-600/80"
            : "bg-black/70",
        )}
      >
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full",
            isDetecting ? "bg-white animate-pulse" : "bg-muted-foreground",
          )}
        />
        {isDetecting ? "Pose Detected" : "No Pose"}
      </Badge>
      {fps > 0 && (
        <Badge className="bg-black/70 text-white border-0 backdrop-blur-sm font-mono">
          {fps} fps
        </Badge>
      )}
    </div>
  );
}

/**
 * PoseTrainer — Phase 2 main page.
 * Provides webcam access, real-time MediaPipe pose detection,
 * skeleton overlay, joint angle display and landmark debug panel.
 */
export function PoseTrainer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [cameraActive, setCameraActive] = useState(false);

  const { stream, isLoading: isCameraLoading, error: cameraError, startCamera, stopCamera } =
    useCamera(videoRef, { width: 1280, height: 720 });

  const { landmarks, isModelLoading, isDetecting, fps, modelError } =
    usePoseDetection(videoRef, canvasRef, cameraActive && !!stream);

  // When the stream appears, mark camera as active; clean up on stop
  useEffect(() => {
    if (stream) setCameraActive(true);
  }, [stream]);

  const handleToggleCamera = async () => {
    if (cameraActive) {
      stopCamera();
      setCameraActive(false);
    } else {
      await startCamera();
    }
  };

  const hasError = cameraError || modelError;

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pose Trainer</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Real-time body-pose estimation powered by MediaPipe
          </p>
        </div>

        <Button
          onClick={handleToggleCamera}
          disabled={isCameraLoading}
          variant={cameraActive ? "destructive" : "default"}
          className="gap-2 self-start sm:self-auto"
        >
          {isCameraLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : cameraActive ? (
            <CameraOff className="w-4 h-4" />
          ) : (
            <Camera className="w-4 h-4" />
          )}
          {isCameraLoading
            ? "Starting…"
            : cameraActive
              ? "Stop Camera"
              : "Start Camera"}
        </Button>
      </div>

      {/* ── Error banner ── */}
      {hasError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{cameraError ?? modelError}</span>
        </div>
      )}

      {/* ── Main layout: camera + side panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">

        {/* ── Camera feed + skeleton overlay ── */}
        <div className="space-y-3">
          <div
            className={cn(
              "relative rounded-2xl overflow-hidden bg-zinc-950 border shadow-md",
              "aspect-video w-full",
            )}
          >
            {/* Placeholder when camera is off */}
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-muted-foreground">
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center">
                  <Camera className="w-8 h-8" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-medium text-foreground">Camera is off</p>
                  <p className="text-sm">Click "Start Camera" to begin pose detection</p>
                </div>
              </div>
            )}

            <CameraFeed ref={videoRef} mirrored className={!cameraActive ? "invisible" : ""} />
            <SkeletonOverlay ref={canvasRef} mirrored />
            <StatusBadge
              isModelLoading={isModelLoading}
              isDetecting={isDetecting}
              cameraActive={cameraActive}
              fps={fps}
            />
          </div>

          {/* ── Info cards below camera ── */}
          <div className="grid grid-cols-3 gap-3">
            <InfoCard
              icon={<Wifi className="w-4 h-4" />}
              label="Model"
              value={isModelLoading ? "Loading…" : modelError ? "Error" : "Ready"}
              accent={isModelLoading ? "amber" : modelError ? "rose" : "emerald"}
            />
            <InfoCard
              icon={<Activity className="w-4 h-4" />}
              label="Detection"
              value={isDetecting ? "Active" : "Idle"}
              accent={isDetecting ? "emerald" : "neutral"}
            />
            <InfoCard
              icon={<Camera className="w-4 h-4" />}
              label="FPS"
              value={fps > 0 ? `${fps} fps` : "—"}
              accent={fps >= 25 ? "emerald" : fps > 0 ? "amber" : "neutral"}
            />
          </div>
        </div>

        {/* ── Side panel: angles + debug ── */}
        <div className="space-y-5">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <JointAnglesPanel landmarks={landmarks} />
          </div>

          <LandmarkDebugPanel landmarks={landmarks} />
        </div>
      </div>

      {/* ── How-it-works footer ── */}
      <div className="rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground space-y-1">
        <p className="font-medium text-foreground text-sm">How it works</p>
        <p>
          Your webcam stream is processed locally in the browser using{" "}
          <strong>MediaPipe PoseLandmarker</strong> (Lite model). No video is
          sent to any server. The model detects 33 body landmarks per frame and
          draws a skeleton overlay in real time.
        </p>
        <p>
          Joint angles are computed from the 3-point dot-product formula and
          colour-coded: <span className="text-emerald-500 font-medium">green ≥ 150°</span>,{" "}
          <span className="text-amber-400 font-medium">amber 90–149°</span>,{" "}
          <span className="text-rose-400 font-medium">red &lt; 90°</span>.
          Landmarks with low visibility confidence are excluded.
        </p>
      </div>
    </div>
  );
}

/* ── Small info card helper ─────────────────────────────────────────────── */
type Accent = "emerald" | "amber" | "rose" | "neutral";

function InfoCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: Accent;
}) {
  const accentClass: Record<Accent, string> = {
    emerald: "text-emerald-500",
    amber: "text-amber-400",
    rose: "text-rose-400",
    neutral: "text-muted-foreground",
  };

  return (
    <div className="rounded-xl border bg-card p-3 space-y-1 shadow-sm">
      <div className={cn("w-fit", accentClass[accent])}>{icon}</div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}
