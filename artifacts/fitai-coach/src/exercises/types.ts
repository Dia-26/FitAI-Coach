import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

// ── Exercise IDs ────────────────────────────────────────────────────────────
export type ExerciseId = "squat" | "pushup" | "lunge" | "jumping-jack";

// ── Workout modes ────────────────────────────────────────────────────────────
export type WorkoutMode = "reps" | "timer" | "free";

export interface WorkoutConfig {
  exerciseId: ExerciseId;
  mode: WorkoutMode;
  /** Target rep count (reps mode) */
  targetReps: number;
  /** Duration in seconds (timer mode) */
  duration: number;
}

// ── Per-frame result from a detector ────────────────────────────────────────
export interface ExerciseFrameResult {
  /** Human-readable state label, e.g. "Standing", "Bottom" */
  state: string;
  /** Completed rep count */
  repCount: number;
  /** Accuracy 0-100 for the last completed rep (0 before first rep) */
  lastRepAccuracy: number;
  /** Running average accuracy across all completed reps */
  averageAccuracy: number;
  /** Real-time form feedback messages (empty when form is good) */
  feedback: string[];
  /** True when user is actively mid-rep */
  isInProgress: boolean;
}

// ── Exercise detector interface ──────────────────────────────────────────────
/**
 * Every exercise module implements this interface.
 * Detectors are stateful — they maintain their own state machine.
 * Call processFrame() once per video frame, reset() to start over.
 */
export interface ExerciseDetector {
  readonly id: ExerciseId;
  readonly name: string;
  /** Process one frame's landmarks and return the updated result */
  processFrame(landmarks: NormalizedLandmark[]): ExerciseFrameResult;
  /** Reset all state (counters, state machine, accuracy history) */
  reset(): void;
  /** Current rep count (mirror of the last ExerciseFrameResult) */
  readonly repCount: number;
  /** Average accuracy across all completed reps */
  readonly averageAccuracy: number;
}

// ── Configurable thresholds (override per exercise) ──────────────────────────
export interface SquatThresholds {
  standingKneeAngle: number; // > this = standing
  descendingKneeAngle: number; // < this = entering descent
  bottomKneeAngle: number; // < this = full depth reached
  ascendingKneeAngle: number; // > this = exiting bottom
  maxForwardLeanHipAngle: number; // < this = leaning too far forward
  maxKneeSymmetryDelta: number; // > this = uneven weight
}

export const DEFAULT_SQUAT_THRESHOLDS: SquatThresholds = {
  standingKneeAngle: 160,
  descendingKneeAngle: 140,
  bottomKneeAngle: 90,
  ascendingKneeAngle: 100,
  maxForwardLeanHipAngle: 45,
  maxKneeSymmetryDelta: 20,
};

export interface PushupThresholds {
  upElbowAngle: number; // > this = arms extended
  descendingElbowAngle: number; // < this = entering descent
  downElbowAngle: number; // < this = full depth reached
  ascendingElbowAngle: number; // > this = exiting bottom
  maxHipSagDelta: number; // hip y deviation from shoulder-ankle line
}

export const DEFAULT_PUSHUP_THRESHOLDS: PushupThresholds = {
  upElbowAngle: 155,
  descendingElbowAngle: 130,
  downElbowAngle: 90,
  ascendingElbowAngle: 100,
  maxHipSagDelta: 0.07,
};

export interface LungeThresholds {
  standingKneeAngle: number;
  lungeKneeAngle: number; // front knee < this = in lunge
  maxTorsoLean: number; // hip angle < this = too far forward
}

export const DEFAULT_LUNGE_THRESHOLDS: LungeThresholds = {
  standingKneeAngle: 155,
  lungeKneeAngle: 100,
  maxTorsoLean: 50,
};

export interface JumpingJackThresholds {
  closedAnkleDist: number; // normalized x-dist < this = feet together
  openAnkleDist: number; // normalized x-dist > this = feet apart
  armsUpThreshold: number; // wrist.y < shoulder.y + this = arms up
  armsDownThreshold: number; // wrist.y > hip.y - this = arms down
}

export const DEFAULT_JUMPING_JACK_THRESHOLDS: JumpingJackThresholds = {
  closedAnkleDist: 0.18,
  openAnkleDist: 0.26,
  armsUpThreshold: 0.05,
  armsDownThreshold: 0.05,
};
