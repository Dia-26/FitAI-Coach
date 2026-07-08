import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const xpHistoryTable = pgTable("xp_history", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(),
  sessionId: integer("session_id"),
  awardedAt: timestamp("awarded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertXpHistorySchema = createInsertSchema(xpHistoryTable).omit({
  id: true,
  awardedAt: true,
});

export type InsertXpHistory = z.infer<typeof insertXpHistorySchema>;
export type XpHistory = typeof xpHistoryTable.$inferSelect;
