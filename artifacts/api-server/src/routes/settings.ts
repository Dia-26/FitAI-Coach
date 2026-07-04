import { Router, type IRouter, type Request } from "express";
import { eq } from "drizzle-orm";
import { db, userSettingsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { UpdateUserSettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

async function getOrCreateSettings(userId: string) {
  let [settings] = await db
    .select()
    .from(userSettingsTable)
    .where(eq(userSettingsTable.clerkUserId, userId));

  if (!settings) {
    [settings] = await db
      .insert(userSettingsTable)
      .values({ clerkUserId: userId })
      .returning();
  }

  return settings;
}

router.get("/settings", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;
  const settings = await getOrCreateSettings(userId);
  res.json({
    ...settings,
    createdAt: settings.createdAt.toISOString(),
    updatedAt: settings.updatedAt.toISOString(),
  });
});

router.patch("/settings", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;
  const parsed = UpdateUserSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await getOrCreateSettings(userId);

  const [settings] = await db
    .update(userSettingsTable)
    .set(parsed.data)
    .where(eq(userSettingsTable.clerkUserId, userId))
    .returning();

  res.json({
    ...settings,
    createdAt: settings.createdAt.toISOString(),
    updatedAt: settings.updatedAt.toISOString(),
  });
});

export default router;
