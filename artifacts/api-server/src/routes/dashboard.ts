import { Router, type IRouter, type Request } from "express";
import { eq, desc } from "drizzle-orm";
import { db, userProfilesTable, workoutHistoryTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;

  const [profile] = await db
    .select()
    .from(userProfilesTable)
    .where(eq(userProfilesTable.clerkUserId, userId));

  const recentWorkouts = await db
    .select()
    .from(workoutHistoryTable)
    .where(eq(workoutHistoryTable.clerkUserId, userId))
    .orderBy(desc(workoutHistoryTable.completedAt))
    .limit(5);

  const fitnessGoalLabel = profile
    ? profile.fitnessGoal.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())
    : "General Fitness";

  const recentActivity = recentWorkouts.map((w, i) => ({
    id: w.id,
    label: `Completed: ${w.name}`,
    timestamp: w.completedAt.toISOString(),
    type: "workout",
  }));

  res.json({
    todaysWorkout: "Upper Body Strength",
    caloriesBurned: recentWorkouts.reduce((sum, w) => sum + w.caloriesBurned, 0) || 0,
    currentStreak: recentWorkouts.length,
    fitnessGoal: fitnessGoalLabel,
    weeklyProgressPercent: Math.min(recentWorkouts.length * 20, 100),
    recentActivity,
    upcomingWorkout: "Lower Body & Core",
  });
});

export default router;
