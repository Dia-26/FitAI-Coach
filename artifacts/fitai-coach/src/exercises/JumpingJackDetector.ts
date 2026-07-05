import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { ExerciseFrameResult, ExerciseId, JumpingJackThresholds } from "./types";
import { LandmarkIndex } from "@/utils/poseAngles";
import { DEFAULT_JUMPING_JACK_THRESHOLDS } from "./types";

/**
 * Jumping Jack state machine:
 *
 *   IDLE ──► CLOSED (arms down, feet together)
 *               ──► OPEN (arms up, feet apart)
 *               ──► CLOSED (rep++)
 *
 * Uses normalized landmark positions (not angles) for speed.
 * Feet: compare left/right ankle x-distance.
 * Arms: compare wrist y to shoulder y (y=0 is top, so wrist.y < shoulder.y = arms up).
 */

type JJState = "IDLE" | "CLOSED" | "OPEN";

const L = LandmarkIndex;
const VIS = 0.35;

function get(lms: NormalizedLandmark[], i: number): NormalizedLandmark | null {
  const lm = lms[i];
  return lm && (lm.visibility ?? 1) >= VIS ? lm : null;
}

export class JumpingJackDetector {
  readonly id: ExerciseId = "jumping-jack";
  readonly name = "Jumping Jacks";

  private state: JJState = "IDLE";
  private _repCount = 0;
  private _repScores: number[] = [];
  private _feedback: string[] = [];
  private _isInProgress = false;

  /** Peak metrics recorded during the OPEN phase — scored at rep completion */
  private peakAnkleDist = 0;
  private peakArmHeightDelta = 0;

  private thresholds: JumpingJackThresholds;

  constructor(thresholds: Partial<JumpingJackThresholds> = {}) {
    this.thresholds = { ...DEFAULT_JUMPING_JACK_THRESHOLDS, ...thresholds };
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
    this.peakAnkleDist = 0;
    this.peakArmHeightDelta = 0;
  }

  processFrame(lms: NormalizedLandmark[]): ExerciseFrameResult {
    const T = this.thresholds;
    this._feedback = [];

    const lAnkle = get(lms, L.LEFT_ANKLE);
    const rAnkle = get(lms, L.RIGHT_ANKLE);
    const lWrist = get(lms, L.LEFT_WRIST);
    const rWrist = get(lms, L.RIGHT_WRIST);
    const lShoulder = get(lms, L.LEFT_SHOULDER);
    const rShoulder = get(lms, L.RIGHT_SHOULDER);
    const lHip = get(lms, L.LEFT_HIP);
    const rHip = get(lms, L.RIGHT_HIP);

    if (!lAnkle || !rAnkle || !lWrist || !rWrist || !lShoulder || !rShoulder) {
      this.state = "IDLE";
      return this.buildResult();
    }

    const ankleDist = Math.abs(lAnkle.x - rAnkle.x);
    const avgShoulderY = (lShoulder.y + rShoulder.y) / 2;
    const avgWristY = (lWrist.y + rWrist.y) / 2;
    // In normalized coords: smaller y = higher in frame
    // Arms UP: wristY < shoulderY (wrists above shoulders)
    const armsUp = avgWristY < avgShoulderY - T.armsUpThreshold;
    // Arms DOWN: wrists below hips
    const avgHipY = lHip && rHip ? (lHip.y + rHip.y) / 2 : avgShoulderY + 0.3;
    const armsDown = avgWristY > avgHipY - T.armsDownThreshold;

    const feetTogether = ankleDist < T.closedAnkleDist;
    const feetApart = ankleDist > T.openAnkleDist;

    const isClosed = feetTogether && armsDown;
    const isOpen = feetApart && armsUp;

    // ── State machine ─────────────────────────────────────────────────────
    switch (this.state) {
      case "IDLE":
        if (isClosed) this.state = "CLOSED";
        break;

      case "CLOSED":
        if (isOpen) {
          this.state = "OPEN";
          this._isInProgress = true;
          // Reset peak trackers for this rep
          this.peakAnkleDist = ankleDist;
          this.peakArmHeightDelta = avgShoulderY - avgWristY;
        }
        break;

      case "OPEN":
        // Accumulate peak open-phase metrics for accurate scoring
        if (ankleDist > this.peakAnkleDist) this.peakAnkleDist = ankleDist;
        const armDelta = avgShoulderY - avgWristY;
        if (armDelta > this.peakArmHeightDelta) this.peakArmHeightDelta = armDelta;

        if (isClosed) {
          // Rep complete — score using peak open-phase metrics
          const score = this.computeScore(this.peakAnkleDist, this.peakArmHeightDelta);
          this._repScores.push(score);
          this._repCount++;
          this._isInProgress = false;
          this.state = "CLOSED";
          this.peakAnkleDist = 0;
          this.peakArmHeightDelta = 0;
        }
        break;
    }

    // ── Form feedback ─────────────────────────────────────────────────────
    if (this.state === "OPEN") {
      if (!armsUp) {
        this._feedback.push("Raise your arms fully above your head.");
      }
      if (!feetApart) {
        this._feedback.push("Jump your feet further apart.");
      }
    }

    return this.buildResult();
  }

  /**
   * Score based on peak open-phase metrics (best ankle spread and arm height
   * reached during the OPEN state), not the closing-frame values.
   */
  private computeScore(peakAnkleDist: number, peakArmHeightDelta: number): number {
    let score = 0;
    const T = this.thresholds;

    // Foot spread (40 pts)
    if (peakAnkleDist > T.openAnkleDist + 0.1) score += 40;
    else if (peakAnkleDist > T.openAnkleDist) score += 30;
    else score += 10;

    // Arm height (40 pts): wrist clearly above shoulder at peak
    if (peakArmHeightDelta > 0.2) score += 40;
    else if (peakArmHeightDelta > 0.1) score += 30;
    else if (peakArmHeightDelta > 0.0) score += 15;

    // Completion (20 pts) — always awarded for full OPEN→CLOSED cycle
    score += 20;

    return score;
  }

  private buildResult(): ExerciseFrameResult {
    const labels: Record<JJState, string> = {
      IDLE: "Position yourself",
      CLOSED: "Ready",
      OPEN: "Open!",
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
