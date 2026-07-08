import { Router, type IRouter, type Request } from "express";
import { eq, desc } from "drizzle-orm";
import { db, exerciseSessionsTable, xpHistoryTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { calculateLevel, calculateStreak } from "../lib/fitness";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

router.get("/analytics/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;

  const sessions = await db
    .select()
    .from(exerciseSessionsTable)
    .where(eq(exerciseSessionsTable.clerkUserId, userId));

  const xpRows = await db
    .select()
    .from(xpHistoryTable)
    .where(eq(xpHistoryTable.clerkUserId, userId));

  const totalWorkouts = sessions.length;
  const totalReps = sessions.reduce((s, x) => s + x.repCount, 0);
  const totalCalories = sessions.reduce((s, x) => s + x.caloriesBurned, 0);
  const avgAccuracy = totalWorkouts
    ? Math.round(sessions.reduce((s, x) => s + x.avgAccuracy, 0) / totalWorkouts)
    : 0;
  const totalXp = xpRows.reduce((s, x) => s + x.amount, 0);
  const levelInfo = calculateLevel(totalXp);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklySessions = sessions.filter((s) => s.completedAt >= weekAgo);

  const currentStreak = calculateStreak(sessions.map((s) => s.completedAt));

  res.json({
    totalWorkouts,
    totalReps,
    totalCalories,
    avgAccuracy,
    currentStreak,
    totalXp,
    level: levelInfo.level,
    levelTitle: levelInfo.title,
    xpIntoLevel: levelInfo.xpIntoLevel,
    xpToNextLevel: levelInfo.xpToNextLevel,
    weeklyWorkouts: weeklySessions.length,
    weeklyCalories: weeklySessions.reduce((s, x) => s + x.caloriesBurned, 0),
  });
});

router.get("/analytics/charts", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;

  const sessions = await db
    .select()
    .from(exerciseSessionsTable)
    .where(eq(exerciseSessionsTable.clerkUserId, userId))
    .orderBy(desc(exerciseSessionsTable.completedAt))
    .limit(30);

  const recentSessions = [...sessions]
    .reverse()
    .map((s) => ({
      date: s.completedAt.toISOString().slice(0, 10),
      calories: s.caloriesBurned,
      accuracy: Math.round(s.avgAccuracy),
      reps: s.repCount,
      exercise: s.exerciseName,
    }));

  const distributionMap = new Map<string, number>();
  for (const s of sessions) {
    distributionMap.set(s.exerciseName, (distributionMap.get(s.exerciseName) ?? 0) + 1);
  }
  const exerciseDistribution = Array.from(distributionMap.entries()).map(
    ([exercise, count]) => ({ exercise, count }),
  );

  res.json({ recentSessions, exerciseDistribution });
});

export default router;
