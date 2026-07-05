import { useRef, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useWorkoutSession } from "@/hooks/useWorkoutSession";
import { CameraFeed } from "@/components/pose/CameraFeed";
import { SkeletonOverlay } from "@/components/pose/SkeletonOverlay";
import { RepCounter } from "@/components/workout/RepCounter";
import { FeedbackPanel } from "@/components/workout/FeedbackPanel";
import { AccuracyScore } from "@/components/workout/AccuracyScore";
import { WorkoutTimer } from "@/components/workout/WorkoutTimer";
import { getExerciseMeta } from "@/exercises/registry";
import type { WorkoutConfig } from "@/exercises/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Camera,
  CameraOff,
  Loader2,
  AlertCircle,
  RotateCcw,
  ArrowLeft,
  Trophy,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_CONFIG: WorkoutConfig = {
  exerciseId: "squat",
  mode: "reps",
  targetReps: 15,
  duration: 60,
};

function loadConfig(): WorkoutConfig {
  try {
    const raw = sessionStorage.getItem("workoutConfig");
    if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_CONFIG;
}

/** Completion overlay shown when the workout finishes */
function CompletionOverlay({
  repCount,
  averageAccuracy,
  exerciseName,
  onReset,
  onBack,
}: {
  repCount: number;
  averageAccuracy: number;
  exerciseName: string;
  onReset: () => void;
  onBack: () => void;
}) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm rounded-2xl">
      <div className="text-center text-white space-y-4 px-6">
        <Trophy className="w-12 h-12 text-yellow-400 mx-auto" />
        <div>
          <h2 className="text-2xl font-bold">Workout Complete!</h2>
          <p className="text-white/70 mt-1">{exerciseName}</p>
        </div>
        <div className="flex items-center justify-center gap-8">
          <div>
            <p className="text-4xl font-bold text-emerald-400 tabular-nums">{repCount}</p>
            <p className="text-xs text-white/60 mt-0.5">Reps</p>
          </div>
          <div className="w-px h-12 bg-white/20" />
          <div>
            <p className="text-4xl font-bold text-emerald-400 tabular-nums">
              {averageAccuracy > 0 ? `${averageAccuracy}%` : "—"}
            </p>
            <p className="text-xs text-white/60 mt-0.5">Avg Accuracy</p>
          </div>
        </div>
        <div className="flex gap-3 justify-center pt-2">
          <Button variant="secondary" onClick={onBack} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Exercises
          </Button>
          <Button onClick={onReset} className="gap-2">
            <RotateCcw className="w-4 h-4" />
            Do Another
          </Button>
        </div>
      </div>
    </div>
  );
}

/** FPS + model status badge overlaid on camera */
function CameraStatusBadges({
  fps,
  isModelLoading,
  isDetecting,
  cameraActive,
}: {
  fps: number;
  isModelLoading: boolean;
  isDetecting: boolean;
  cameraActive: boolean;
}) {
  if (!cameraActive) return null;
  return (
    <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
      {isModelLoading ? (
        <Badge className="bg-black/70 text-white border-0 gap-1.5 backdrop-blur-sm">
          <Loader2 className="w-3 h-3 animate-spin" />
          Loading model…
        </Badge>
      ) : (
        <Badge
          className={cn(
            "text-white border-0 gap-1.5 backdrop-blur-sm",
            isDetecting ? "bg-emerald-600/80" : "bg-black/70",
          )}
        >
          <span className={cn("w-1.5 h-1.5 rounded-full", isDetecting ? "bg-white animate-pulse" : "bg-muted-foreground")} />
          {isDetecting ? "Tracking" : "No Pose"}
        </Badge>
      )}
      {fps > 0 && (
        <Badge className="bg-black/70 text-white border-0 backdrop-blur-sm font-mono">
          {fps} fps
        </Badge>
      )}
    </div>
  );
}

export function WorkoutSession() {
  const [, navigate] = useLocation();
  const [config] = useState<WorkoutConfig>(loadConfig);
  const meta = getExerciseMeta(config.exerciseId);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    isModelLoading,
    modelError,
    isCameraLoading,
    cameraError,
    cameraActive,
    startCamera,
    stopCamera,
    display,
    resetWorkout,
  } = useWorkoutSession(videoRef, canvasRef, config);

  // Auto-start camera when model finishes loading
  useEffect(() => {
    if (!isModelLoading && !cameraActive && !modelError) {
      startCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModelLoading]);

  const handleBack = () => {
    stopCamera();
    navigate("/workout");
  };

  const handleReset = () => {
    resetWorkout();
  };

  const hasError = cameraError || modelError;

  return (
    <div className="space-y-4">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={handleBack} className="-ml-2">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">{meta.icon}</span>
              <h1 className="text-xl font-bold tracking-tight">{meta.name}</h1>
            </div>
            <p className="text-xs text-muted-foreground">
              {config.mode === "reps"
                ? `${config.targetReps} reps`
                : config.mode === "timer"
                  ? `${config.duration}s`
                  : "Free mode"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </Button>
          <Button
            variant={cameraActive ? "destructive" : "default"}
            size="sm"
            onClick={cameraActive ? stopCamera : startCamera}
            disabled={isCameraLoading || isModelLoading}
            className="gap-1.5"
          >
            {isCameraLoading || isModelLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : cameraActive ? (
              <CameraOff className="w-3.5 h-3.5" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
            {isCameraLoading ? "Starting…" : isModelLoading ? "Loading…" : cameraActive ? "Stop" : "Camera"}
          </Button>
        </div>
      </div>

      {/* ── Error ── */}
      {hasError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{cameraError ?? modelError}</span>
        </div>
      )}

      {/* ── Main grid: camera + sidebar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-5 items-start">

        {/* ── Camera + overlay ── */}
        <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border aspect-video shadow-lg">
          {!cameraActive && !isCameraLoading && !isModelLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
                <Camera className="w-7 h-7" />
              </div>
              <p className="text-sm">Camera starting…</p>
            </div>
          )}
          {isModelLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm">Loading AI model…</p>
              <p className="text-xs text-muted-foreground/60">First load may take a moment</p>
            </div>
          )}

          <CameraFeed ref={videoRef} mirrored className={!cameraActive ? "invisible" : ""} />
          <SkeletonOverlay ref={canvasRef} mirrored />

          <CameraStatusBadges
            fps={display.fps}
            isModelLoading={isModelLoading}
            isDetecting={display.isDetecting}
            cameraActive={cameraActive}
          />

          {display.isComplete && (
            <CompletionOverlay
              repCount={display.repCount}
              averageAccuracy={display.averageAccuracy}
              exerciseName={meta.name}
              onReset={() => { handleReset(); }}
              onBack={handleBack}
            />
          )}
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-4">

          {/* Rep counter */}
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <RepCounter
              repCount={display.repCount}
              targetReps={config.targetReps}
              mode={config.mode}
              exerciseName={meta.name}
            />
          </div>

          {/* Accuracy + Timer row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border bg-card p-4 shadow-sm flex items-center justify-center">
              <AccuracyScore score={display.averageAccuracy} size="sm" />
            </div>
            <div className="rounded-2xl border bg-card p-4 shadow-sm flex items-center justify-center">
              <WorkoutTimer
                elapsedSeconds={display.elapsedSeconds}
                totalSeconds={config.mode === "timer" ? config.duration : undefined}
              />
            </div>
          </div>

          {/* Last rep accuracy flash */}
          {display.lastRepAccuracy > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-secondary/50 px-3 py-2 text-sm">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-muted-foreground">Last rep: </span>
              <span className="font-semibold ml-auto tabular-nums">
                {display.lastRepAccuracy}%
              </span>
            </div>
          )}

          {/* Feedback panel */}
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <FeedbackPanel
              feedback={display.feedback}
              isDetecting={display.isDetecting}
              exerciseState={display.exerciseState}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
