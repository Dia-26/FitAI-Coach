/** Calories burned per rep, by exercise id. */
export const CAL_PER_REP: Record<string, number> = {
  squat: 0.35,
  pushup: 0.5,
  lunge: 0.3,
  "jumping-jack": 0.2,
};

export function calculateCalories(
  exerciseId: string,
  repCount: number,
  durationSec: number,
): number {
  const perRep = CAL_PER_REP[exerciseId] ?? 0.3;
  const calories = repCount * perRep + (durationSec / 60) * 4;
  return Math.max(0, Math.round(calories));
}

/** Base XP formula: 50 base + 1/rep above 10 + 0.5/accuracy point + 25 perfect-form bonus. */
export function calculateSessionXp(repCount: number, avgAccuracy: number): number {
  let xp = 50;
  xp += Math.max(0, repCount - 10);
  xp += Math.round(avgAccuracy * 0.5);
  if (avgAccuracy >= 90) xp += 25;
  return xp;
}

export const XP_PER_LEVEL = 500;

export const LEVEL_TITLES = [
  "Beginner",
  "Fitness Starter",
  "Active",
  "Athlete",
  "Intermediate",
  "Advanced",
  "Expert",
  "Champion",
  "Elite",
  "Master",
];

export interface LevelInfo {
  level: number;
  title: string;
  xpIntoLevel: number;
  xpToNextLevel: number;
}

export function calculateLevel(totalXp: number): LevelInfo {
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = totalXp % XP_PER_LEVEL;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  return {
    level,
    title,
    xpIntoLevel,
    xpToNextLevel: XP_PER_LEVEL - xpIntoLevel,
  };
}

/** Compute the current daily streak (consecutive days with at least one session) from a list of completion dates, most recent first. */
export function calculateStreak(completedDates: Date[]): number {
  if (completedDates.length === 0) return 0;

  const dayKeys = new Set(
    completedDates.map((d) => d.toISOString().slice(0, 10)),
  );

  let streak = 0;
  const cursor = new Date();
  cursor.setUTCHours(0, 0, 0, 0);

  // Allow the streak to still count if today has no session yet but yesterday does.
  if (!dayKeys.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (dayKeys.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
}
