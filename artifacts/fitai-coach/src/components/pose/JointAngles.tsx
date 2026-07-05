import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { computeJointAngles, type JointAngles } from "@/utils/poseAngles";
import { cn } from "@/lib/utils";

interface AngleGaugeProps {
  label: string;
  side: "L" | "R";
  angle: number | null;
}

/** Colour-codes angle severity: straight (green), mid (amber), bent (red) */
function getAngleColor(angle: number): string {
  if (angle >= 150) return "text-emerald-500";
  if (angle >= 90) return "text-amber-400";
  return "text-rose-400";
}

function AngleGauge({ label, side, angle }: AngleGaugeProps) {
  const hasValue = angle !== null;
  const barWidth = hasValue ? `${((angle as number) / 180) * 100}%` : "0%";
  const colorClass = hasValue ? getAngleColor(angle as number) : "text-muted-foreground";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
          <span
            className={cn(
              "inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold",
              side === "L"
                ? "bg-sky-500/20 text-sky-400"
                : "bg-violet-500/20 text-violet-400",
            )}
          >
            {side}
          </span>
          {label}
        </span>
        <span className={cn("font-mono font-semibold tabular-nums", colorClass)}>
          {hasValue ? `${angle}°` : "—"}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-100",
            hasValue
              ? angle! >= 150
                ? "bg-emerald-500"
                : angle! >= 90
                  ? "bg-amber-400"
                  : "bg-rose-400"
              : "bg-muted",
          )}
          style={{ width: barWidth }}
        />
      </div>
    </div>
  );
}

interface JointAnglesProps {
  landmarks: NormalizedLandmark[] | null;
  className?: string;
}

/**
 * Computes and displays real-time joint angles for knees, elbows, hips,
 * and shoulders using pose landmarks from usePoseDetection.
 */
export function JointAnglesPanel({ landmarks, className }: JointAnglesProps) {
  const angles: JointAngles = landmarks
    ? computeJointAngles(landmarks)
    : {
        leftElbow: null,
        rightElbow: null,
        leftKnee: null,
        rightKnee: null,
        leftHip: null,
        rightHip: null,
        leftShoulder: null,
        rightShoulder: null,
      };

  const sections = [
    {
      title: "Elbow",
      items: [
        { side: "L" as const, angle: angles.leftElbow },
        { side: "R" as const, angle: angles.rightElbow },
      ],
    },
    {
      title: "Knee",
      items: [
        { side: "L" as const, angle: angles.leftKnee },
        { side: "R" as const, angle: angles.rightKnee },
      ],
    },
    {
      title: "Hip",
      items: [
        { side: "L" as const, angle: angles.leftHip },
        { side: "R" as const, angle: angles.rightHip },
      ],
    },
    {
      title: "Shoulder",
      items: [
        { side: "L" as const, angle: angles.leftShoulder },
        { side: "R" as const, angle: angles.rightShoulder },
      ],
    },
  ];

  return (
    <div className={cn("space-y-4", className)}>
      <h3 className="text-sm font-semibold tracking-tight">Joint Angles</h3>

      {!landmarks && (
        <p className="text-xs text-muted-foreground py-2">
          No pose detected. Step into frame to see angles.
        </p>
      )}

      {sections.map((section) => (
        <div key={section.title} className="space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-medium">
            {section.title}
          </p>
          {section.items.map(({ side, angle }) => (
            <AngleGauge
              key={side}
              label={side === "L" ? "Left" : "Right"}
              side={side}
              angle={angle}
            />
          ))}
        </div>
      ))}

      <p className="text-[10px] text-muted-foreground pt-1">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />
        ≥150° straight&nbsp;&nbsp;
        <span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1" />
        90–149°&nbsp;&nbsp;
        <span className="inline-block w-2 h-2 rounded-full bg-rose-400 mr-1" />
        &lt;90° bent
      </p>
    </div>
  );
}
