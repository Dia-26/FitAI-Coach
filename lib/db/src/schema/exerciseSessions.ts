import {
  pgTable,
  serial,
  text,
  integer,
  real,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const exerciseSessionsTable = pgTable("exercise_sessions", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  exerciseId: text("exercise_id").notNull(),
  exerciseName: text("exercise_name").notNull(),
  repCount: integer("rep_count").notNull().default(0),
  avgAccuracy: real("avg_accuracy").notNull().default(0),
  durationSec: integer("duration_sec").notNull().default(0),
  caloriesBurned: integer("calories_burned").notNull().default(0),
  xpEarned: integer("xp_earned").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertExerciseSessionSchema = createInsertSchema(exerciseSessionsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertExerciseSession = z.infer<typeof insertExerciseSessionSchema>;
export type ExerciseSession = typeof exerciseSessionsTable.$inferSelect;
