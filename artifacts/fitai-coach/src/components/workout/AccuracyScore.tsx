import { cn } from "@/lib/utils";

interface AccuracyScoreProps {
  score: number; // 0-100
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function getScoreColor(score: number): string {
  if (score >= 80) return "#10b981"; // emerald
  if (score >= 60) return "#f59e0b"; // amber
  return "#f43f5e"; // rose
}

function getScoreLabel(score: number): string {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Good";
  if (score >= 60) return "Fair";
  if (score > 0) return "Needs work";
  return "—";
}

/**
 * Circular accuracy gauge with SVG arc.
 * Displays the accuracy percentage in the centre with a colour-coded ring.
 */
export function AccuracyScore({
  score,
  label = "Accuracy",
  size = "md",
  className,
}: AccuracyScoreProps) {
  const radius = size === "lg" ? 44 : size === "sm" ? 28 : 36;
  const stroke = size === "lg" ? 6 : size === "sm" ? 4 : 5;
  const viewBox = (radius + stroke) * 2;
  const cx = viewBox / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = getScoreColor(score);

  const textSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-xl";
  const wrapSize =
    size === "lg" ? "w-28 h-28" : size === "sm" ? "w-16 h-16" : "w-20 h-20";

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <div className={cn("relative flex items-center justify-center", wrapSize)}>
        <svg
          viewBox={`0 0 ${viewBox} ${viewBox}`}
          className="absolute inset-0 w-full h-full -rotate-90"
        >
          {/* Track */}
          <circle
            cx={cx}
            cy={cx}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-secondary"
          />
          {/* Progress */}
          {score > 0 && (
            <circle
              cx={cx}
              cy={cx}
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 0.4s ease" }}
            />
          )}
        </svg>
        <div className="relative text-center">
          <span
            className={cn("font-bold tabular-nums", textSize)}
            style={{ color: score > 0 ? color : undefined }}
          >
            {score > 0 ? `${score}` : "—"}
          </span>
          {score > 0 && (
            <span className="block text-[10px] text-muted-foreground leading-none">
              %
            </span>
          )}
        </div>
      </div>
      {score > 0 && (
        <p className="text-[11px] font-medium" style={{ color }}>
          {getScoreLabel(score)}
        </p>
      )}
    </div>
  );
}
