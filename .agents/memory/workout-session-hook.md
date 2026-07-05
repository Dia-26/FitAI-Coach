---
name: Workout session hook
description: Key design decisions for the useWorkoutSession hook in FitAI Coach
---

## Single RAF loop contract
`useWorkoutSession` owns exactly one RAF chain at a time. `startCamera()` cancels any stale RAF before starting a new one and uses two ref guards (`cameraActiveRef`, `cameraLoadingRef`) to make it idempotent.

**Why:** Without the guard, auto-start effect + user button can trigger two concurrent RAF chains sharing the same canvas — a race found in code review.

## Throttled state updates
RAF runs at ~60fps but `setDisplay()` only fires every 66ms (~15Hz). Uses `lastUpdateRef` compared to `performance.now()`.

**Why:** Calling setState at 60fps causes excessive re-renders; 15Hz is imperceptible to users but eliminates the overhead.

## Completion modes
- reps: `isCompleteRef.current = true` when `repCount >= targetReps`
- timer: complete when `elapsed >= duration`
- free: never auto-complete

`isCompleteRef` is a ref (not state) so the RAF loop can check it without stale closure issues.

## Cleanup guarantees
- `stopCamera()` cancels RAF, stops tracks, clears canvas, resets both ref guards
- `useEffect` cleanup on unmount: cancels RAF + stops tracks + closes PoseLandmarker
- `startCamera()` also stops any lingering stream before acquiring a new one

## Detector lifecycle
`createDetector(exerciseId)` is called in a `useEffect([config.exerciseId])` — not on every render. The detector ref is stable inside the RAF callback.
