import { Router, type IRouter, type Request } from "express";
import { eq, desc, and, gte } from "drizzle-orm";
import { z } from "zod/v4";
import {
  db,
  exerciseSessionsTable,
  workoutHistoryTable,
  xpHistoryTable,
  achievementsTable,
} from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { calculateCalories, calculateSessionXp, calculateLevel } from "../lib/fitness";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

const CreateSessionBody = z.object({
  exerciseId: z.string().min(1),
  exerciseName: z.string().min(1),
  repCount: z.number().int().min(0),
  avgAccuracy: z.number().min(0).max(100),
  durationSec: z.number().int().min(0),
});

const ACHIEVEMENT_CHECKS: Array<{
  title: string;
  check: (ctx: {
    totalWorkouts: number;
    totalReps: number;
    totalCalories: number;
    sessionAccuracy: number;
    sessionCalories: number;
    weeklyWorkouts: number;
  }) => boolean;
}> = [
  { title: "First Workout", check: (c) => c.totalWorkouts >= 1 },
  { title: "Week Warrior", check: (c) => c.weeklyWorkouts >= 5 },
  { title: "Streak Starter", check: (c) => c.totalWorkouts >= 3 },
  { title: "Calorie Crusher", check: (c) => c.sessionCalories >= 100 },
];

router.post("/exercise-sessions", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { exerciseId, exerciseName, repCount, avgAccuracy, durationSec } = parsed.data;

  const caloriesBurned = calculateCalories(exerciseId, repCount, durationSec);
  const xpEarned = calculateSessionXp(repCount, avgAccuracy);

  const [session] = await db
    .insert(exerciseSessionsTable)
    .values({
      clerkUserId: userId,
      exerciseId,
      exerciseName,
      repCount,
      avgAccuracy,
      durationSec,
      caloriesBurned,
      xpEarned,
    })
    .returning();

  // Keep the legacy workout_history table (used by the dashboard) in sync.
  await db.insert(workoutHistoryTable).values({
    clerkUserId: userId,
    name: exerciseName,
    durationMin: Math.max(1, Math.round(durationSec / 60)),
    caloriesBurned,
    status: "completed",
  });

  await db.insert(xpHistoryTable).values({
    clerkUserId: userId,
    amount: xpEarned,
    reason: `Completed ${exerciseName}`,
    sessionId: session.id,
  });

  // Aggregate stats for achievement + level checks
  const allSessions = await db
    .select()
    .from(exerciseSessionsTable)
    .where(eq(exerciseSessionsTable.clerkUserId, userId));

  const totalWorkouts = allSessions.length;
  const totalReps = allSessions.reduce((s, x) => s + x.repCount, 0);
  const totalCalories = allSessions.reduce((s, x) => s + x.caloriesBurned, 0);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklyWorkouts = allSessions.filter((s) => s.completedAt >= weekAgo).length;

  const allXp = await db
    .select()
    .from(xpHistoryTable)
    .where(eq(xpHistoryTable.clerkUserId, userId));
  const totalXp = allXp.reduce((s, x) => s + x.amount, 0);
  const levelInfo = calculateLevel(totalXp);

  // Unlock achievements
  const existingAchievements = await db
    .select()
    .from(achievementsTable)
    .where(eq(achievementsTable.clerkUserId, userId));

  const newlyUnlocked: string[] = [];
  for (const rule of ACHIEVEMENT_CHECKS) {
    const existing = existingAchievements.find((a) => a.title === rule.title);
    if (!existing || existing.earned) continue;
    const unlocked = rule.check({
      totalWorkouts,
      totalReps,
      totalCalories,
      sessionAccuracy: avgAccuracy,
      sessionCalories: caloriesBurned,
      weeklyWorkouts,
    });
    if (unlocked) {
      await db
        .update(achievementsTable)
        .set({ earned: true, earnedAt: new Date() })
        .where(eq(achievementsTable.id, existing.id));
      newlyUnlocked.push(rule.title);
    }
  }

  res.status(201).json({
    id: session.id,
    caloriesBurned,
    xpEarned,
    totalXp,
    level: levelInfo.level,
    levelTitle: levelInfo.title,
    xpToNextLevel: levelInfo.xpToNextLevel,
    newAchievements: newlyUnlocked,
  });
});

router.get("/exercise-sessions", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;
  const limit = Math.min(Number(req.query.limit) || 50, 200);

  const sessions = await db
    .select()
    .from(exerciseSessionsTable)
    .where(eq(exerciseSessionsTable.clerkUserId, userId))
    .orderBy(desc(exerciseSessionsTable.completedAt))
    .limit(limit);

  res.json(
    sessions.map((s) => ({
      id: s.id,
      exerciseId: s.exerciseId,
      exerciseName: s.exerciseName,
      repCount: s.repCount,
      avgAccuracy: s.avgAccuracy,
      durationSec: s.durationSec,
      caloriesBurned: s.caloriesBurned,
      xpEarned: s.xpEarned,
      completedAt: s.completedAt.toISOString(),
    })),
  );
});

export default router;
