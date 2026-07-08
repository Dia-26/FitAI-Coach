import {
  pgTable,
  serial,
  text,
  real,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const voicePreferencesTable = pgTable("voice_preferences", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  enabled: boolean("enabled").notNull().default(true),
  voiceId: text("voice_id").notNull().default("alloy"),
  voiceSpeed: real("voice_speed").notNull().default(1.0),
  volume: real("volume").notNull().default(1.0),
  coachRepMilestones: boolean("coach_rep_milestones").notNull().default(true),
  coachFormFeedback: boolean("coach_form_feedback").notNull().default(true),
  coachMotivation: boolean("coach_motivation").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertVoicePreferencesSchema = createInsertSchema(voicePreferencesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertVoicePreferences = z.infer<typeof insertVoicePreferencesSchema>;
export type VoicePreferences = typeof voicePreferencesTable.$inferSelect;
