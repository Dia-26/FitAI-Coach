import { cn } from "@/lib/utils";

interface RepCounterProps {
  repCount: number;
  targetReps: number;
  mode: "reps" | "timer" | "free";
  exerciseName: string;
  className?: string;
}

/**
 * Large, glanceable rep counter.
 * Shows "X / Y" in reps mode, just "X" in timer/free mode.
 */
export function RepCounter({
  repCount,
  targetReps,
  mode,
  exerciseName,
  className,
}: RepCounterProps) {
  const pct = mode === "reps" && targetReps > 0
    ? Math.min(1, repCount / targetReps)
    : null;

  return (
    <div className={cn("text-center space-y-1", className)}>
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {exerciseName}
      </p>

      <div className="flex items-end justify-center gap-1 leading-none">
        <span
          className={cn(
            "font-bold tabular-nums transition-all",
            repCount === 0 ? "text-5xl text-muted-foreground" : "text-6xl text-foreground",
          )}
        >
          {repCount}
        </span>
        {mode === "reps" && (
          <span className="text-2xl text-muted-foreground font-medium mb-1">
            /{targetReps}
          </span>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {mode === "reps"
          ? repCount === 0
            ? "Start when ready"
            : targetReps - repCount > 0
              ? `${targetReps - repCount} remaining`
              : "Target reached! 🎉"
          : mode === "timer"
            ? "reps"
            : "reps completed"}
      </p>

      {pct !== null && (
        <div className="mt-2 h-1.5 w-full rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
