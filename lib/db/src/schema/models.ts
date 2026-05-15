import { pgTable, serial, text, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gemmaModelsTable = pgTable("gemma_models", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  sizeGb: real("size_gb").notNull(),
  isActive: boolean("is_active").notNull().default(false),
  isDownloaded: boolean("is_downloaded").notNull().default(false),
  downloadProgress: real("download_progress"),
  recommendedFor: text("recommended_for").notNull(),
  paramCount: text("param_count").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGemmaModelSchema = createInsertSchema(gemmaModelsTable).omit({ createdAt: true });
export type InsertGemmaModel = z.infer<typeof insertGemmaModelSchema>;
export type GemmaModel = typeof gemmaModelsTable.$inferSelect;
