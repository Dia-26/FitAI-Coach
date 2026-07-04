import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workoutHistoryTable = pgTable("workout_history", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  name: text("name").notNull(),
  durationMin: integer("duration_min").notNull(),
  caloriesBurned: integer("calories_burned").notNull().default(0),
  status: text("status").notNull().default("completed"),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWorkoutHistorySchema = createInsertSchema(workoutHistoryTable).omit({
  id: true,
  createdAt: true,
});

export type InsertWorkoutHistory = z.infer<typeof insertWorkoutHistorySchema>;
export type WorkoutHistory = typeof workoutHistoryTable.$inferSelect;
