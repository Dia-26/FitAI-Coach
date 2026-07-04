import { Router, type IRouter, type Request } from "express";
import { eq } from "drizzle-orm";
import { db, achievementsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

const DEFAULT_ACHIEVEMENTS = [
  { title: "First Workout", description: "Complete your first workout session", icon: "Dumbbell" },
  { title: "Week Warrior", description: "Work out 5 days in a week", icon: "Calendar" },
  { title: "Streak Starter", description: "Maintain a 3-day workout streak", icon: "Zap" },
  { title: "Goal Setter", description: "Complete your profile and set a fitness goal", icon: "Target" },
  { title: "Early Bird", description: "Complete a morning workout before 8am", icon: "Sun" },
  { title: "Calorie Crusher", description: "Burn over 500 calories in one session", icon: "Flame" },
];

router.get("/achievements", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;

  let userAchievements = await db
    .select()
    .from(achievementsTable)
    .where(eq(achievementsTable.clerkUserId, userId));

  // Seed default achievements for new users
  if (userAchievements.length === 0) {
    const inserted = await db
      .insert(achievementsTable)
      .values(DEFAULT_ACHIEVEMENTS.map((a) => ({ ...a, clerkUserId: userId })))
      .returning();
    userAchievements = inserted;
  }

  res.json(
    userAchievements.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      icon: a.icon,
      earned: a.earned,
      earnedAt: a.earnedAt ? a.earnedAt.toISOString() : null,
    })),
  );
});

export default router;
