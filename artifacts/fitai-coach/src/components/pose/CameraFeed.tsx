import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface CameraFeedProps {
  /** Mirror the feed horizontally (default true for front-facing camera) */
  mirrored?: boolean;
  className?: string;
}

/**
 * Pure video element for displaying the webcam feed.
 * The ref must be forwarded so parent hooks can attach the MediaStream.
 */
export const CameraFeed = forwardRef<HTMLVideoElement, CameraFeedProps>(
  ({ mirrored = true, className }, ref) => {
    return (
      <video
        ref={ref}
        className={cn(
          "w-full h-full object-cover bg-black",
          mirrored && "scale-x-[-1]",
          className,
        )}
        autoPlay
        playsInline
        muted
        aria-label="Live camera feed"
      />
    );
  },
);
CameraFeed.displayName = "CameraFeed";
