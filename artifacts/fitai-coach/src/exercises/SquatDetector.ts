import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { calculateAngle, LandmarkIndex } from "@/utils/poseAngles";
import type { ExerciseFrameResult, ExerciseId, SquatThresholds } from "./types";
import { DEFAULT_SQUAT_THRESHOLDS } from "./types";

/**
 * Squat state machine:
 *
 *   IDLE ──► STANDING ──► DESCENDING ──► BOTTOM ──► ASCENDING ──► STANDING (rep++)
 *                ▲                                      │
 *                └──────────────────────────────────────┘ (aborted if re-standing early)
 *
 * A rep is counted only when the user reaches BOTTOM (knee < 90°) and then
 * fully extends back to STANDING (knee > 160°).
 */

type SquatState = "IDLE" | "STANDING" | "DESCENDING" | "BOTTOM" | "ASCENDING";

const L = LandmarkIndex;

const VISIBILITY_THRESHOLD = 0.4;

function get(lms: NormalizedLandmark[], i: number): NormalizedLandmark | null {
  const lm = lms[i];
  return lm && (lm.visibility ?? 1) >= VISIBILITY_THRESHOLD ? lm : null;
}

function angle3(
  lms: NormalizedLandmark[],
  a: number,
  b: number,
  c: number,
): number | null {
  const A = get(lms, a);
  const B = get(lms, b);
  const C = get(lms, c);
  if (!A || !B || !C) return null;
  return calculateAngle(A, B, C);
}

export class SquatDetector {
  readonly id: ExerciseId = "squat";
  readonly name = "Squats";

  private state: SquatState = "IDLE";
  private _repCount = 0;
  private _repScores: number[] = [];
  private _feedback: string[] = [];
  private _isInProgress = false;

  /** Track min knee angle reached during this descent */
  private minKneeAngleDuringRep = 180;
  /** Track min hip angle during descent (for posture check) */
  private minHipAngleDuringRep = 180;

  private thresholds: SquatThresholds;

  constructor(thresholds: Partial<SquatThresholds> = {}) {
    this.thresholds = { ...DEFAULT_SQUAT_THRESHOLDS, ...thresholds };
  }

  get repCount(): number { return this._repCount; }
  get averageAccuracy(): number {
    if (!this._repScores.length) return 0;
    return Math.round(this._repScores.reduce((a, b) => a + b, 0) / this._repScores.length);
  }

  reset(): void {
    this.state = "IDLE";
    this._repCount = 0;
    this._repScores = [];
    this._feedback = [];
    this._isInProgress = false;
    this.minKneeAngleDuringRep = 180;
    this.minHipAngleDuringRep = 180;
  }

  processFrame(lms: NormalizedLandmark[]): ExerciseFrameResult {
    const T = this.thresholds;
    this._feedback = [];

    // ── Compute angles ────────────────────────────────────────────────────
    const leftKnee = angle3(lms, L.LEFT_HIP, L.LEFT_KNEE, L.LEFT_ANKLE);
    const rightKnee = angle3(lms, L.RIGHT_HIP, L.RIGHT_KNEE, L.RIGHT_ANKLE);
    const leftHip = angle3(lms, L.LEFT_SHOULDER, L.LEFT_HIP, L.LEFT_KNEE);
    const rightHip = angle3(lms, L.RIGHT_SHOULDER, L.RIGHT_HIP, L.RIGHT_KNEE);

    if (leftKnee === null && rightKnee === null) {
      this.state = "IDLE";
      return this.buildResult();
    }

    const kneeAngle = this.avg(leftKnee, rightKnee)!;
    const hipAngle = this.avg(leftHip, rightHip);

    // Track per-rep minimums during descent / bottom
    if (this.state === "DESCENDING" || this.state === "BOTTOM" || this.state === "ASCENDING") {
      if (kneeAngle < this.minKneeAngleDuringRep) this.minKneeAngleDuringRep = kneeAngle;
      if (hipAngle !== null && hipAngle < this.minHipAngleDuringRep)
        this.minHipAngleDuringRep = hipAngle;
    }

    // ── State transitions ─────────────────────────────────────────────────
    switch (this.state) {
      case "IDLE":
        if (kneeAngle > T.standingKneeAngle) this.state = "STANDING";
        break;

      case "STANDING":
        if (kneeAngle < T.descendingKneeAngle) {
          this.state = "DESCENDING";
          this._isInProgress = true;
          this.minKneeAngleDuringRep = kneeAngle;
          this.minHipAngleDuringRep = hipAngle ?? 180;
        }
        break;

      case "DESCENDING":
        if (kneeAngle < T.bottomKneeAngle) {
          this.state = "BOTTOM";
        } else if (kneeAngle > T.standingKneeAngle) {
          // Aborted — didn't reach depth
          this.state = "STANDING";
          this._isInProgress = false;
          this.minKneeAngleDuringRep = 180;
          this.minHipAngleDuringRep = 180;
        }
        break;

      case "BOTTOM":
        if (kneeAngle > T.ascendingKneeAngle) this.state = "ASCENDING";
        break;

      case "ASCENDING":
        if (kneeAngle > T.standingKneeAngle) {
          // ── Rep completed ──
          const score = this.computeScore(leftKnee, rightKnee);
          this._repScores.push(score);
          this._repCount++;
          this._isInProgress = false;
          this.state = "STANDING";
          this.minKneeAngleDuringRep = 180;
          this.minHipAngleDuringRep = 180;
        } else if (kneeAngle < T.bottomKneeAngle - 5) {
          this.state = "BOTTOM";
        }
        break;
    }

    // ── Real-time form feedback ───────────────────────────────────────────
    if (this.state === "BOTTOM" || this.state === "ASCENDING") {
      if (hipAngle !== null && hipAngle < T.maxForwardLeanHipAngle) {
        this._feedback.push("Keep your chest up.");
      }
    }

    if (this.state === "DESCENDING") {
      if (hipAngle !== null && hipAngle < T.maxForwardLeanHipAngle) {
        this._feedback.push("Keep your chest up.");
      }
    }

    // Knee symmetry (uneven weight)
    if (leftKnee !== null && rightKnee !== null) {
      if (Math.abs(leftKnee - rightKnee) > T.maxKneeSymmetryDelta) {
        this._feedback.push("Maintain even weight distribution.");
      }
    }

    // Knee alignment (detect knee cave: knee x should align with ankle x)
    this.checkKneeAlignment(lms);

    return this.buildResult();
  }

  private checkKneeAlignment(lms: NormalizedLandmark[]) {
    if (this.state !== "BOTTOM" && this.state !== "DESCENDING") return;
    const lKnee = get(lms, L.LEFT_KNEE);
    const lAnkle = get(lms, L.LEFT_ANKLE);
    const rKnee = get(lms, L.RIGHT_KNEE);
    const rAnkle = get(lms, L.RIGHT_ANKLE);

    if (lKnee && lAnkle && rKnee && rAnkle) {
      // In a mirrored image, left/right are swapped in x
      // Check if knee x is far from ankle x
      const lDelta = Math.abs(lKnee.x - lAnkle.x);
      const rDelta = Math.abs(rKnee.x - rAnkle.x);
      if (lDelta > 0.07 || rDelta > 0.07) {
        this._feedback.push("Keep your knees aligned with your toes.");
      }
    }
  }

  private computeScore(leftKnee: number | null, rightKnee: number | null): number {
    let score = 0;

    // Depth (40 pts): reached bottom < 90°?
    if (this.minKneeAngleDuringRep < 70) score += 40;
    else if (this.minKneeAngleDuringRep < 80) score += 30;
    else if (this.minKneeAngleDuringRep < 90) score += 20;
    else score += 5; // partial credit

    // Symmetry (30 pts)
    if (leftKnee !== null && rightKnee !== null) {
      const delta = Math.abs(leftKnee - rightKnee);
      if (delta < 5) score += 30;
      else if (delta < 10) score += 20;
      else if (delta < 20) score += 10;
    } else {
      score += 15; // one side not visible — give partial
    }

    // Posture/chest upright (30 pts)
    if (this.minHipAngleDuringRep > 60) score += 30;
    else if (this.minHipAngleDuringRep > 45) score += 20;
    else if (this.minHipAngleDuringRep > 30) score += 10;

    return score;
  }

  private avg(a: number | null, b: number | null): number | null {
    if (a !== null && b !== null) return Math.round((a + b) / 2);
    return a ?? b;
  }

  private buildResult(): ExerciseFrameResult {
    const stateLabels: Record<SquatState, string> = {
      IDLE: "Position yourself",
      STANDING: "Standing",
      DESCENDING: "Going down…",
      BOTTOM: "Hold!",
      ASCENDING: "Coming up…",
    };
    return {
      state: stateLabels[this.state],
      repCount: this._repCount,
      lastRepAccuracy: this._repScores[this._repScores.length - 1] ?? 0,
      averageAccuracy: this.averageAccuracy,
      feedback: [...this._feedback],
      isInProgress: this._isInProgress,
    };
  }
}
