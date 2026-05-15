import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const learningSessionsTable = pgTable("learning_sessions", {
  id: serial("id").primaryKey(),
  topic: text("topic").notNull(),
  mode: text("mode").notNull().default("learn"),
  durationMinutes: integer("duration_minutes"),
  rating: integer("rating"),
  conversationId: integer("conversation_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertLearningSessionSchema = createInsertSchema(learningSessionsTable).omit({ id: true, createdAt: true });
export type InsertLearningSession = z.infer<typeof insertLearningSessionSchema>;
export type LearningSession = typeof learningSessionsTable.$inferSelect;
