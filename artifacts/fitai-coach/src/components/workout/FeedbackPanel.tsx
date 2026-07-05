import { cn } from "@/lib/utils";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface FeedbackPanelProps {
  feedback: string[];
  isDetecting: boolean;
  exerciseState: string;
  className?: string;
}

/**
 * Real-time form feedback panel.
 * Shows green "Good form!" when no issues are detected,
 * or lists specific correction cues in amber/red.
 */
export function FeedbackPanel({
  feedback,
  isDetecting,
  exerciseState,
  className,
}: FeedbackPanelProps) {
  const hasIssues = feedback.length > 0;

  return (
    <div className={cn("space-y-2", className)}>
      {/* State badge */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Status
        </p>
        {isDetecting && (
          <span className="flex items-center gap-1 text-xs text-emerald-500 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        )}
      </div>

      <div
        className={cn(
          "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          isDetecting
            ? "bg-secondary text-foreground"
            : "bg-muted/50 text-muted-foreground",
        )}
      >
        {exerciseState}
      </div>

      {/* Form feedback */}
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pt-1">
        Form Feedback
      </p>

      {!isDetecting ? (
        <p className="text-xs text-muted-foreground">
          Step into the camera frame to begin.
        </p>
      ) : !hasIssues ? (
        <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Good form! Keep it up.</span>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {feedback.map((msg, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-sm text-amber-600 dark:text-amber-400"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{msg}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
