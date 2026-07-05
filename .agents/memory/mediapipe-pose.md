---
name: MediaPipe Pose integration
description: How @mediapipe/tasks-vision is loaded and used for real-time pose detection in FitAI Coach
---

## Setup
- Package: `@mediapipe/tasks-vision@0.10.35`
- WASM loaded from CDN: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm`
- Model: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`
- No Vite special config needed — tasks-vision loads WASM from URL at runtime.

## Key decisions
- `runningMode: "VIDEO"` + `detectForVideo(video, performance.now())` — required for webcam streams.
- `numPoses: 1` — single-person detection, adequate for fitness use case.
- GPU delegate tried first, CPU as fallback — GPU can silently fail in some browser environments.

**Why:** GPU delegate throws in some sandboxed / headless environments; silent CPU fallback avoids white-screen crash.

## Lifecycle rules
- `PoseLandmarker.close()` must be called on unmount — done in `usePoseDetection` cleanup effect.
- `MediaStream.getTracks().forEach(t => t.stop())` must be called on unmount — `useCamera` has a dedicated `useEffect` cleanup that does this unconditionally.

**Why:** Webcam stays "active" (green indicator light) if tracks are not stopped; a lifecycle bug was caught in code review.

## Camera error handling
- `getUserMedia` result stored temporarily; only committed to state after `video.play()` succeeds.
- If `play()` throws, tracks are stopped immediately before surfacing the error.

## Performance
- `lastVideoTime` guard skips `detectForVideo` if video frame hasn't advanced (avoids double-detection on same frame).
- `requestAnimationFrame` drives the loop — naturally rate-limited to display refresh.
- FPS computed via 1-second sliding window.

## Landmark indices
- Key: LEFT_SHOULDER=11, RIGHT_SHOULDER=12, LEFT_ELBOW=13, RIGHT_ELBOW=14, LEFT_WRIST=15, RIGHT_WRIST=16
- LEFT_HIP=23, RIGHT_HIP=24, LEFT_KNEE=25, RIGHT_KNEE=26, LEFT_ANKLE=27, RIGHT_ANKLE=28
- Visibility threshold: 0.3 (landmarks below this are excluded from angle calc)
