import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

/** MediaPipe BlazePose landmark indices */
export const LandmarkIndex = {
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

export const LANDMARK_NAMES: Record<number, string> = {
  0: "Nose",
  1: "L Eye Inner",
  2: "L Eye",
  3: "L Eye Outer",
  4: "R Eye Inner",
  5: "R Eye",
  6: "R Eye Outer",
  7: "L Ear",
  8: "R Ear",
  9: "Mouth L",
  10: "Mouth R",
  11: "L Shoulder",
  12: "R Shoulder",
  13: "L Elbow",
  14: "R Elbow",
  15: "L Wrist",
  16: "R Wrist",
  17: "L Pinky",
  18: "R Pinky",
  19: "L Index",
  20: "R Index",
  21: "L Thumb",
  22: "R Thumb",
  23: "L Hip",
  24: "R Hip",
  25: "L Knee",
  26: "R Knee",
  27: "L Ankle",
  28: "R Ankle",
  29: "L Heel",
  30: "R Heel",
  31: "L Foot",
  32: "R Foot",
};

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Calculates the angle in degrees at joint B, formed by the ray A→B and C→B.
 * Returns the interior angle (0–180°).
 */
export function calculateAngle(a: Point3D, b: Point3D, c: Point3D): number {
  const ba = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  const bc = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };
  const dot = ba.x * bc.x + ba.y * bc.y + ba.z * bc.z;
  const magBa = Math.sqrt(ba.x ** 2 + ba.y ** 2 + ba.z ** 2);
  const magBc = Math.sqrt(bc.x ** 2 + bc.y ** 2 + bc.z ** 2);
  if (magBa === 0 || magBc === 0) return 0;
  const cosAngle = Math.max(-1, Math.min(1, dot / (magBa * magBc)));
  return Math.round((Math.acos(cosAngle) * 180) / Math.PI);
}

const VISIBILITY_THRESHOLD = 0.3;

function getLandmark(
  landmarks: NormalizedLandmark[],
  index: number,
): NormalizedLandmark | null {
  const lm = landmarks[index];
  if (!lm) return null;
  if ((lm.visibility ?? 1) < VISIBILITY_THRESHOLD) return null;
  return lm;
}

function angleBetween(
  landmarks: NormalizedLandmark[],
  ai: number,
  bi: number,
  ci: number,
): number | null {
  const a = getLandmark(landmarks, ai);
  const b = getLandmark(landmarks, bi);
  const c = getLandmark(landmarks, ci);
  if (!a || !b || !c) return null;
  return calculateAngle(a, b, c);
}

export interface JointAngles {
  leftElbow: number | null;
  rightElbow: number | null;
  leftKnee: number | null;
  rightKnee: number | null;
  leftHip: number | null;
  rightHip: number | null;
  leftShoulder: number | null;
  rightShoulder: number | null;
}

/** Computes all tracked joint angles from a set of pose landmarks. */
export function computeJointAngles(
  landmarks: NormalizedLandmark[],
): JointAngles {
  const L = LandmarkIndex;
  return {
    leftElbow: angleBetween(landmarks, L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST),
    rightElbow: angleBetween(landmarks, L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST),
    leftKnee: angleBetween(landmarks, L.LEFT_HIP, L.LEFT_KNEE, L.LEFT_ANKLE),
    rightKnee: angleBetween(landmarks, L.RIGHT_HIP, L.RIGHT_KNEE, L.RIGHT_ANKLE),
    leftHip: angleBetween(landmarks, L.LEFT_SHOULDER, L.LEFT_HIP, L.LEFT_KNEE),
    rightHip: angleBetween(landmarks, L.RIGHT_SHOULDER, L.RIGHT_HIP, L.RIGHT_KNEE),
    leftShoulder: angleBetween(landmarks, L.LEFT_ELBOW, L.LEFT_SHOULDER, L.LEFT_HIP),
    rightShoulder: angleBetween(landmarks, L.RIGHT_ELBOW, L.RIGHT_SHOULDER, L.RIGHT_HIP),
  };
}
