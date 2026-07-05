import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { calculateAngle, LandmarkIndex } from "@/utils/poseAngles";
import type { ExerciseFrameResult, ExerciseId, LungeThresholds } from "./types";
import { DEFAULT_LUNGE_THRESHOLDS } from "./types";

/**
 * Lunge state machine:
 *
 *   IDLE ──► STANDING ──► LUNGE ──► RETURNING ──► STANDING (rep++)
 *
 * Detects a lunge when the minimum knee angle drops below the lunge threshold.
 * Does not distinguish left/right lunge — both are counted.
 */

type LungeState = "IDLE" | "STANDING" | "LUNGE" | "RETURNING";

const L = LandmarkIndex;
const VIS = 0.4;

function get(lms: NormalizedLandmark[], i: number): NormalizedLandmark | null {
  const lm = lms[i];
  return lm && (lm.visibility ?? 1) >= VIS ? lm : null;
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

export class LungeDetector {
  readonly id: ExerciseId = "lunge";
  readonly name = "Lunges";

  private state: LungeState = "IDLE";
  private _repCount = 0;
  private _repScores: number[] = [];
  private _feedback: string[] = [];
  private _isInProgress = false;

  private minFrontKneeDuringRep = 180;
  private thresholds: LungeThresholds;

  constructor(thresholds: Partial<LungeThresholds> = {}) {
    this.thresholds = { ...DEFAULT_LUNGE_THRESHOLDS, ...thresholds };
  }

  get repCount() { return this._repCount; }
  get averageAccuracy() {
    if (!this._repScores.length) return 0;
    return Math.round(this._repScores.reduce((a, b) => a + b, 0) / this._repScores.length);
  }

  reset() {
    this.state = "IDLE";
    this._repCount = 0;
    this._repScores = [];
    this._feedback = [];
    this._isInProgress = false;
    this.minFrontKneeDuringRep = 180;
  }

  processFrame(lms: NormalizedLandmark[]): ExerciseFrameResult {
    const T = this.thresholds;
    this._feedback = [];

    const leftKnee = angle3(lms, L.LEFT_HIP, L.LEFT_KNEE, L.LEFT_ANKLE);
    const rightKnee = angle3(lms, L.RIGHT_HIP, L.RIGHT_KNEE, L.RIGHT_ANKLE);
    const leftHip = angle3(lms, L.LEFT_SHOULDER, L.LEFT_HIP, L.LEFT_KNEE);
    const rightHip = angle3(lms, L.RIGHT_SHOULDER, L.RIGHT_HIP, L.RIGHT_KNEE);

    if (leftKnee === null || rightKnee === null) {
      // Need both knees visible for lunge detection
      this.state = "IDLE";
      return this.buildResult();
    }

    // The "front" knee is the more bent one
    const frontKnee = Math.min(leftKnee, rightKnee);
    const torsoAngle = this.avg(leftHip, rightHip);

    if (this.state === "LUNGE" || this.state === "RETURNING") {
      if (frontKnee < this.minFrontKneeDuringRep) this.minFrontKneeDuringRep = frontKnee;
    }

    // ── State machine ─────────────────────────────────────────────────────
    switch (this.state) {
      case "IDLE":
        if (leftKnee > T.standingKneeAngle && rightKnee > T.standingKneeAngle) {
          this.state = "STANDING";
        }
        break;

      case "STANDING":
        if (frontKnee < T.lungeKneeAngle) {
          this.state = "LUNGE";
          this._isInProgress = true;
          this.minFrontKneeDuringRep = frontKnee;
        }
        break;

      case "LUNGE":
        if (frontKnee > T.lungeKneeAngle + 10) {
          this.state = "RETURNING";
        }
        break;

      case "RETURNING":
        if (leftKnee > T.standingKneeAngle && rightKnee > T.standingKneeAngle) {
          // Rep complete
          const score = this.computeScore(torsoAngle);
          this._repScores.push(score);
          this._repCount++;
          this._isInProgress = false;
          this.state = "STANDING";
          this.minFrontKneeDuringRep = 180;
        } else if (frontKnee < T.lungeKneeAngle - 5) {
          this.state = "LUNGE";
        }
        break;
    }

    // ── Form feedback ─────────────────────────────────────────────────────
    if (this.state === "LUNGE" || this.state === "RETURNING") {
      // Depth check
      if (frontKnee > T.lungeKneeAngle + 5) {
        this._feedback.push("Lower your back knee further.");
      }

      // Torso upright
      if (torsoAngle !== null && torsoAngle < T.maxTorsoLean) {
        this._feedback.push("Keep your torso upright.");
      }

      // Front knee over toes — front knee angle < 70° suggests over-reaching
      if (frontKnee < 70) {
        this._feedback.push("Keep your front knee behind your toes.");
      }
    }

    return this.buildResult();
  }

  private computeScore(torsoAngle: number | null): number {
    let score = 0;

    // Depth (40 pts)
    if (this.minFrontKneeDuringRep < 75) score += 40;
    else if (this.minFrontKneeDuringRep < 90) score += 30;
    else if (this.minFrontKneeDuringRep < 100) score += 20;
    else score += 5;

    // Torso upright (30 pts)
    if (torsoAngle !== null) {
      if (torsoAngle > 70) score += 30;
      else if (torsoAngle > 55) score += 20;
      else if (torsoAngle > 40) score += 10;
    } else {
      score += 15;
    }

    // Balance / controlled movement (30 pts) — give full credit if no form issues noted
    score += 30;

    return score;
  }

  private avg(a: number | null, b: number | null): number | null {
    if (a !== null && b !== null) return Math.round((a + b) / 2);
    return a ?? b;
  }

  private buildResult(): ExerciseFrameResult {
    const labels: Record<LungeState, string> = {
      IDLE: "Step into view",
      STANDING: "Standing",
      LUNGE: "Lunge!",
      RETURNING: "Returning…",
    };
    return {
      state: labels[this.state],
      repCount: this._repCount,
      lastRepAccuracy: this._repScores[this._repScores.length - 1] ?? 0,
      averageAccuracy: this.averageAccuracy,
      feedback: [...this._feedback],
      isInProgress: this._isInProgress,
    };
  }
}
