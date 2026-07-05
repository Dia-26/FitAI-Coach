import { cn } from "@/lib/utils";

interface WorkoutTimerProps {
  elapsedSeconds: number;
  /** Set for countdown mode (timer mode) */
  totalSeconds?: number;
  className?: string;
}

function formatTime(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.floor(Math.max(0, seconds) % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

/**
 * Workout timer display.
 * In timer mode (totalSeconds set): shows countdown.
 * In reps/free mode: shows elapsed time counting up.
 */
export function WorkoutTimer({
  elapsedSeconds,
  totalSeconds,
  className,
}: WorkoutTimerProps) {
  const isCountdown = totalSeconds !== undefined && totalSeconds > 0;
  const displaySeconds = isCountdown
    ? Math.max(0, totalSeconds - elapsedSeconds)
    : elapsedSeconds;

  const pct = isCountdown && totalSeconds > 0
    ? Math.max(0, 1 - elapsedSeconds / totalSeconds)
    : null;

  const urgent = isCountdown && displaySeconds <= 10 && displaySeconds > 0;

  return (
    <div className={cn("text-center", className)}>
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">
        {isCountdown ? "Time Left" : "Elapsed"}
      </p>
      <span
        className={cn(
          "font-mono font-bold text-2xl tabular-nums transition-colors",
          urgent ? "text-rose-500" : "text-foreground",
        )}
      >
        {formatTime(displaySeconds)}
      </span>
      {pct !== null && (
        <div className="mt-2 h-1 w-full rounded-full bg-secondary overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-1000",
              urgent ? "bg-rose-500" : "bg-primary",
            )}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
