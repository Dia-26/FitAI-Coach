---
name: Exercise detector architecture
description: How exercise detectors are structured and key design decisions for FitAI Coach
---

## Pattern
Each detector is a standalone class (no shared abstract base) that implements the ExerciseDetector interface from `src/exercises/types.ts`. The registry (`src/exercises/registry.ts`) exports `createDetector(id)` to instantiate them.

## File locations
- `src/exercises/types.ts` — ExerciseDetector interface, all threshold types with defaults
- `src/exercises/SquatDetector.ts`, PushupDetector.ts, LungeDetector.ts, JumpingJackDetector.ts
- `src/exercises/registry.ts` — EXERCISE_META array + createDetector() factory

## State machine pattern
Each detector uses a private string union state type (`type SquatState = "IDLE" | "STANDING" | ...`).
Thresholds are configurable via constructor (Partial<ThresholdType> merged with defaults).

## Accuracy scoring
- Score computed per-rep when state machine completes a rep cycle
- Pushed to `_repScores[]`; `averageAccuracy` is the running mean
- JumpingJack: peak open-phase metrics (ankle dist, arm height) are accumulated during OPEN state and scored at OPEN→CLOSED transition. **Do NOT score using closing-frame values** — this was a bug found in code review.

## Hysteresis / false-count prevention
- All detectors use separate entry/exit thresholds (e.g. squat: enter descent at 140°, abort back to standing at 160°)
- Detectors require passing through a "bottom" state before counting a rep (no partial-rep counting)

**Why:** Simple threshold crossing causes false counts on noisy landmarks; two-threshold hysteresis stabilises the state machine.
