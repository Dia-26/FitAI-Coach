import { useCallback, useEffect, useRef, useState } from "react";

export interface CameraOptions {
  width?: number;
  height?: number;
  facingMode?: "user" | "environment";
}

export interface UseCameraReturn {
  stream: MediaStream | null;
  isLoading: boolean;
  error: string | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
}

export function useCamera(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  options: CameraOptions = {},
): UseCameraReturn {
  const { width = 640, height = 480, facingMode = "user" } = options;
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    let mediaStream: MediaStream | null = null;
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: width }, height: { ideal: height }, facingMode },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }
      // Only commit stream to state if everything succeeded
      streamRef.current = mediaStream;
      setStream(mediaStream);
    } catch (err) {
      // If we acquired a stream but play() failed, stop tracks immediately
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) videoRef.current.srcObject = null;
      const message =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera permission denied. Please allow camera access in your browser settings."
          : err instanceof Error
            ? err.message
            : "Failed to access camera.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [videoRef, width, height, facingMode]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [videoRef]);

  // Guaranteed teardown on unmount — prevents webcam staying active after navigation
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  return { stream, isLoading, error, startCamera, stopCamera };
}
