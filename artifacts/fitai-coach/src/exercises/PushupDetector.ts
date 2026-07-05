import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { calculateAngle, LandmarkIndex } from "@/utils/poseAngles";
import type { ExerciseFrameResult, ExerciseId, PushupThresholds } from "./types";
import { DEFAULT_PUSHUP_THRESHOLDS } from "./types";

/**
 * Pushup state machine:
 *
 *   IDLE ──► UP ──► DESCENDING ──► DOWN ──► ASCENDING ──► UP (rep++)
 *
 * A rep requires reaching DOWN (elbow < 90°) and returning to UP (elbow > 155°).
 * Form validation checks body alignment (hip sag / pike) throughout.
 */

type PushupState = "IDLE" | "UP" | "DESCENDING" | "DOWN" | "ASCENDING";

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

export class PushupDetector {
  readonly id: ExerciseId = "pushup";
  readonly name = "Pushups";

  private state: PushupState = "IDLE";
  private _repCount = 0;
  private _repScores: number[] = [];
  private _feedback: string[] = [];
  private _isInProgress = false;

  private minElbowAngleDuringRep = 180;
  private formIssuesDuringRep = 0;
  private thresholds: PushupThresholds;

  constructor(thresholds: Partial<PushupThresholds> = {}) {
    this.thresholds = { ...DEFAULT_PUSHUP_THRESHOLDS, ...thresholds };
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
    this.minElbowAngleDuringRep = 180;
    this.formIssuesDuringRep = 0;
  }

  processFrame(lms: NormalizedLandmark[]): ExerciseFrameResult {
    const T = this.thresholds;
    this._feedback = [];

    const leftElbow = angle3(lms, L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST);
    const rightElbow = angle3(lms, L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST);
    const leftShoulder = angle3(lms, L.LEFT_ELBOW, L.LEFT_SHOULDER, L.LEFT_HIP);
    const rightShoulder = angle3(lms, L.RIGHT_ELBOW, L.RIGHT_SHOULDER, L.RIGHT_HIP);

    if (leftElbow === null && rightElbow === null) {
      this.state = "IDLE";
      return this.buildResult();
    }

    const elbowAngle = this.avg(leftElbow, rightElbow)!;
    const shoulderAngle = this.avg(leftShoulder, rightShoulder);

    if (this.state === "DESCENDING" || this.state === "DOWN" || this.state === "ASCENDING") {
      if (elbowAngle < this.minElbowAngleDuringRep) this.minElbowAngleDuringRep = elbowAngle;
    }

    // ── State machine ─────────────────────────────────────────────────────
    switch (this.state) {
      case "IDLE":
        if (elbowAngle > T.upElbowAngle) this.state = "UP";
        break;

      case "UP":
        if (elbowAngle < T.descendingElbowAngle) {
          this.state = "DESCENDING";
          this._isInProgress = true;
          this.minElbowAngleDuringRep = elbowAngle;
          this.formIssuesDuringRep = 0;
        }
        break;

      case "DESCENDING":
        if (elbowAngle < T.downElbowAngle) {
          this.state = "DOWN";
        } else if (elbowAngle > T.upElbowAngle) {
          // Aborted — didn't reach depth
          this.state = "UP";
          this._isInProgress = false;
          this.minElbowAngleDuringRep = 180;
        }
        break;

      case "DOWN":
        if (elbowAngle > T.ascendingElbowAngle) this.state = "ASCENDING";
        break;

      case "ASCENDING":
        if (elbowAngle > T.upElbowAngle) {
          const score = this.computeScore();
          this._repScores.push(score);
          this._repCount++;
          this._isInProgress = false;
          this.state = "UP";
          this.minElbowAngleDuringRep = 180;
          this.formIssuesDuringRep = 0;
        } else if (elbowAngle < T.downElbowAngle - 5) {
          this.state = "DOWN";
        }
        break;
    }

    // ── Form feedback ─────────────────────────────────────────────────────
    if (this.state !== "IDLE" && this.state !== "UP") {
      // Body alignment: check hip position relative to shoulder-ankle line
      const aligned = this.checkBodyAlignment(lms);
      if (!aligned.ok) {
        this._feedback.push(aligned.message);
        this.formIssuesDuringRep++;
      }

      // Arm extension check when returning up
      if (this.state === "ASCENDING" && elbowAngle < T.upElbowAngle - 20) {
        this._feedback.push("Fully extend your arms.");
      }

      // Chest depth
      if (this.state === "DESCENDING" && elbowAngle < T.descendingElbowAngle) {
        this._feedback.push("Lower your chest further.");
      }

      // Shoulder alignment
      if (shoulderAngle !== null && shoulderAngle < 60) {
        this._feedback.push("Keep your elbows closer to your body.");
      }
    }

    return this.buildResult();
  }

  private checkBodyAlignment(lms: NormalizedLandmark[]): { ok: boolean; message: string } {
    const lShoulder = get(lms, L.LEFT_SHOULDER);
    const rShoulder = get(lms, L.RIGHT_SHOULDER);
    const lHip = get(lms, L.LEFT_HIP);
    const rHip = get(lms, L.RIGHT_HIP);
    const lAnkle = get(lms, L.LEFT_ANKLE);
    const rAnkle = get(lms, L.RIGHT_ANKLE);

    if (!lShoulder || !rShoulder || !lHip || !rHip || !lAnkle || !rAnkle) {
      return { ok: true, message: "" };
    }

    const shoulderY = (lShoulder.y + rShoulder.y) / 2;
    const hipY = (lHip.y + rHip.y) / 2;
    const ankleY = (lAnkle.y + rAnkle.y) / 2;

    // Interpolate expected hip Y on the shoulder-ankle line
    const shoulderX = (lShoulder.x + rShoulder.x) / 2;
    const ankleX = (lAnkle.x + rAnkle.x) / 2;
    const hipX = (lHip.x + rHip.x) / 2;

    // t = how far hip is along the shoulder-to-ankle axis (x-wise)
    const totalDist = Math.abs(ankleX - shoulderX);
    if (totalDist < 0.01) return { ok: true, message: "" };
    const t = (hipX - shoulderX) / (ankleX - shoulderX);
    const expectedHipY = shoulderY + t * (ankleY - shoulderY);
    const delta = hipY - expectedHipY;

    const T = this.thresholds;
    if (delta > T.maxHipSagDelta) {
      return { ok: false, message: "Keep your body straight — hips sagging." };
    }
    if (delta < -T.maxHipSagDelta) {
      return { ok: false, message: "Keep your body straight — hips too high." };
    }
    return { ok: true, message: "" };
  }

  private computeScore(): number {
    let score = 0;
    // Depth (40 pts)
    if (this.minElbowAngleDuringRep < 70) score += 40;
    else if (this.minElbowAngleDuringRep < 80) score += 30;
    else if (this.minElbowAngleDuringRep < 90) score += 20;
    else score += 5;

    // Body alignment (40 pts) — penalise by issue count
    const alignScore = Math.max(0, 40 - this.formIssuesDuringRep * 10);
    score += alignScore;

    // Extension (20 pts) — reaching full extension counts
    score += 20;

    return score;
  }

  private avg(a: number | null, b: number | null): number | null {
    if (a !== null && b !== null) return Math.round((a + b) / 2);
    return a ?? b;
  }

  private buildResult(): ExerciseFrameResult {
    const labels: Record<PushupState, string> = {
      IDLE: "Get in position",
      UP: "Starting position",
      DESCENDING: "Going down…",
      DOWN: "Hold!",
      ASCENDING: "Push up!",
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
