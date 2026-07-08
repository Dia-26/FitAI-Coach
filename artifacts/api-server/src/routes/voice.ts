import { Router, type IRouter, type Request } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db, voicePreferencesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { openai, isTtsVoice } from "../lib/openai";
import { logger } from "../lib/logger";

const router: IRouter = Router();

type AuthedRequest = Request & { userId: string };

async function getOrCreatePreferences(userId: string) {
  let [prefs] = await db
    .select()
    .from(voicePreferencesTable)
    .where(eq(voicePreferencesTable.clerkUserId, userId));

  if (!prefs) {
    [prefs] = await db
      .insert(voicePreferencesTable)
      .values({ clerkUserId: userId })
      .returning();
  }

  return prefs;
}

router.get("/voice/preferences", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;
  const prefs = await getOrCreatePreferences(userId);
  res.json({
    enabled: prefs.enabled,
    voiceId: prefs.voiceId,
    voiceSpeed: prefs.voiceSpeed,
    volume: prefs.volume,
    coachRepMilestones: prefs.coachRepMilestones,
    coachFormFeedback: prefs.coachFormFeedback,
    coachMotivation: prefs.coachMotivation,
  });
});

const UpdatePreferencesBody = z.object({
  enabled: z.boolean().optional(),
  voiceId: z.string().optional(),
  voiceSpeed: z.number().min(0.25).max(4).optional(),
  volume: z.number().min(0).max(1).optional(),
  coachRepMilestones: z.boolean().optional(),
  coachFormFeedback: z.boolean().optional(),
  coachMotivation: z.boolean().optional(),
});

router.patch("/voice/preferences", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId;
  const parsed = UpdatePreferencesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await getOrCreatePreferences(userId);

  const [prefs] = await db
    .update(voicePreferencesTable)
    .set(parsed.data)
    .where(eq(voicePreferencesTable.clerkUserId, userId))
    .returning();

  res.json({
    enabled: prefs.enabled,
    voiceId: prefs.voiceId,
    voiceSpeed: prefs.voiceSpeed,
    volume: prefs.volume,
    coachRepMilestones: prefs.coachRepMilestones,
    coachFormFeedback: prefs.coachFormFeedback,
    coachMotivation: prefs.coachMotivation,
  });
});

const TtsBody = z.object({
  text: z.string().min(1).max(600),
  voice: z.string().optional(),
  speed: z.number().min(0.25).max(4).optional(),
});

router.post("/voice/tts", requireAuth, async (req, res): Promise<void> => {
  const parsed = TtsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { text, voice, speed } = parsed.data;
  const ttsVoice = voice && isTtsVoice(voice) ? voice : "alloy";

  try {
    const response = await openai.audio.speech.create({
      model: "tts-1",
      voice: ttsVoice,
      input: text,
      speed: speed ?? 1.0,
      response_format: "mp3",
    });
    const buffer = Buffer.from(await response.arrayBuffer());
    res.set("Content-Type", "audio/mpeg");
    res.set("Cache-Control", "no-store");
    res.send(buffer);
  } catch (err) {
    logger.error({ err }, "TTS generation failed");
    res.status(502).json({ error: "Failed to generate speech" });
  }
});

export default router;
