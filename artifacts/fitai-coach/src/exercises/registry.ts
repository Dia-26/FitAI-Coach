import { SquatDetector } from "./SquatDetector";
import { PushupDetector } from "./PushupDetector";
import { LungeDetector } from "./LungeDetector";
import { JumpingJackDetector } from "./JumpingJackDetector";
import type { ExerciseDetector, ExerciseId } from "./types";

/** Metadata for each exercise (used for the selection UI) */
export interface ExerciseMeta {
  id: ExerciseId;
  name: string;
  description: string;
  muscles: string[];
  icon: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  defaultTargetReps: number;
  /** Instructions shown before starting */
  setupTip: string;
  /** Recommended camera position */
  cameraTip: string;
}

export const EXERCISE_META: ExerciseMeta[] = [
  {
    id: "squat",
    name: "Squats",
    description: "Build lower body strength with full range-of-motion squats.",
    muscles: ["Quads", "Glutes", "Hamstrings", "Core"],
    icon: "🏋️",
    difficulty: "Beginner",
    defaultTargetReps: 15,
    setupTip: "Stand with feet shoulder-width apart, toes slightly out.",
    cameraTip: "Place camera at hip height, 6–8 ft away, side or front view.",
  },
  {
    id: "pushup",
    name: "Pushups",
    description: "Upper-body pushing strength targeting chest and triceps.",
    muscles: ["Chest", "Triceps", "Shoulders", "Core"],
    icon: "💪",
    difficulty: "Intermediate",
    defaultTargetReps: 10,
    setupTip: "Start in high plank — hands under shoulders, body straight.",
    cameraTip: "Place camera at side view, mid-body height.",
  },
  {
    id: "lunge",
    name: "Lunges",
    description: "Unilateral leg strength with balance and stability work.",
    muscles: ["Quads", "Glutes", "Hip Flexors", "Calves"],
    icon: "🦵",
    difficulty: "Beginner",
    defaultTargetReps: 12,
    setupTip: "Stand tall, step forward and lower back knee toward floor.",
    cameraTip: "Place camera at front or side view, full body in frame.",
  },
  {
    id: "jumping-jack",
    name: "Jumping Jacks",
    description: "Full-body cardio warm-up engaging arms and legs together.",
    muscles: ["Full Body", "Cardio", "Shoulders", "Calves"],
    icon: "⚡",
    difficulty: "Beginner",
    defaultTargetReps: 20,
    setupTip: "Stand upright with arms at your sides and feet together.",
    cameraTip: "Place camera front-facing, full body in frame.",
  },
];

/** Create a fresh detector instance for the given exercise */
export function createDetector(id: ExerciseId): ExerciseDetector {
  switch (id) {
    case "squat": return new SquatDetector();
    case "pushup": return new PushupDetector();
    case "lunge": return new LungeDetector();
    case "jumping-jack": return new JumpingJackDetector();
  }
}

export function getExerciseMeta(id: ExerciseId): ExerciseMeta {
  return EXERCISE_META.find((e) => e.id === id) ?? EXERCISE_META[0];
}
