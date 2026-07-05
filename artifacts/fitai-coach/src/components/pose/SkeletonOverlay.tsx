import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface SkeletonOverlayProps {
  /** Mirror to match the mirrored camera feed */
  mirrored?: boolean;
  className?: string;
}

/**
 * Transparent canvas element that sits directly on top of the CameraFeed.
 * The actual drawing is performed by usePoseDetection via DrawingUtils.
 * Must be the same pixel size as the video feed.
 */
export const SkeletonOverlay = forwardRef<HTMLCanvasElement, SkeletonOverlayProps>(
  ({ mirrored = true, className }, ref) => {
    return (
      <canvas
        ref={ref}
        className={cn(
          "absolute inset-0 w-full h-full",
          mirrored && "scale-x-[-1]",
          className,
        )}
        aria-hidden="true"
      />
    );
  },
);
SkeletonOverlay.displayName = "SkeletonOverlay";
