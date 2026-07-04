import { Router, type IRouter, type Request } from "express";
import { eq, desc } from "drizzle-orm";
import { db, workoutHistoryTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

router.get("/workout-history", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;

  const workouts = await db
    .select()
    .from(workoutHistoryTable)
    .where(eq(workoutHistoryTable.clerkUserId, userId))
    .orderBy(desc(workoutHistoryTable.completedAt));

  res.json(
    workouts.map((w) => ({
      id: w.id,
      name: w.name,
      durationMin: w.durationMin,
      caloriesBurned: w.caloriesBurned,
      completedAt: w.completedAt.toISOString(),
      status: w.status,
    })),
  );
});

export default router;
