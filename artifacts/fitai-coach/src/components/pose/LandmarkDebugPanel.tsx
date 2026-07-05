import { useState } from "react";
import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { LANDMARK_NAMES } from "@/utils/poseAngles";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";

interface LandmarkDebugPanelProps {
  landmarks: NormalizedLandmark[] | null;
  className?: string;
}

function fmt(n: number): string {
  return n.toFixed(3);
}

function VisibilityDot({ v }: { v: number | null | undefined }) {
  const val = v ?? 1;
  const color =
    val >= 0.7
      ? "bg-emerald-500"
      : val >= 0.4
        ? "bg-amber-400"
        : "bg-rose-400";
  return (
    <span
      className={cn("inline-block w-2 h-2 rounded-full shrink-0 mt-[3px]", color)}
      title={`Visibility: ${(val * 100).toFixed(0)}%`}
    />
  );
}

/**
 * Collapsible debug panel that displays the raw (x, y, z) coordinates and
 * visibility for every detected landmark. Intended for development and
 * debugging — can be toggled open/closed.
 */
export function LandmarkDebugPanel({ landmarks, className }: LandmarkDebugPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn("border rounded-xl overflow-hidden", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="landmark-debug-list"
        className="w-full flex items-center justify-between px-4 py-3 bg-card hover:bg-secondary/50 transition-colors"
      >
        <span className="text-sm font-semibold tracking-tight">
          Landmark Coordinates
          {landmarks && (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              ({landmarks.length} points)
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {open && (
        <div className="bg-card/50">
          {!landmarks ? (
            <p className="px-4 py-3 text-xs text-muted-foreground">
              No landmarks detected.
            </p>
          ) : (
            <div id="landmark-debug-list" className="max-h-72 overflow-y-auto divide-y divide-border">
              {landmarks.map((lm, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 px-4 py-2 text-[11px] font-mono hover:bg-secondary/40 transition-colors"
                >
                  <VisibilityDot v={lm.visibility} />
                  <div className="flex-1 min-w-0">
                    <span className="text-muted-foreground mr-1.5 not-mono">
                      #{i.toString().padStart(2, "0")}&nbsp;
                      {LANDMARK_NAMES[i] ?? "Unknown"}
                    </span>
                    <br />
                    <span className="text-foreground/80">
                      x:{fmt(lm.x)}&nbsp; y:{fmt(lm.y)}&nbsp; z:{fmt(lm.z)}
                      {lm.visibility != null && (
                        <span className="text-muted-foreground ml-2">
                          vis:{fmt(lm.visibility)}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
