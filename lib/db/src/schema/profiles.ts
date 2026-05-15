import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const profilesTable = pgTable("profiles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  age: integer("age"),
  gender: text("gender"),
  learningStyle: text("learning_style").notNull().default("visual"),
  preferredLanguage: text("preferred_language").notNull().default("english"),
  activeMode: text("active_mode").notNull().default("child"),
  schoolLevel: text("school_level"),
  learningGoal: text("learning_goal"),
  xpPoints: integer("xp_points").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProfileSchema = createInsertSchema(profilesTable).omit({ id: true, createdAt: true });
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Profile = typeof profilesTable.$inferSelect;
