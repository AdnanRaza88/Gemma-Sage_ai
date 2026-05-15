import { Router } from "express";
import { db } from "@workspace/db";
import { gemmaModelsTable } from "@workspace/db";
import { SetActiveModelBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

const formatModel = (m: typeof gemmaModelsTable.$inferSelect) => ({
  id: m.id,
  name: m.name,
  description: m.description,
  sizeGb: m.sizeGb,
  ramRequiredGb: m.ramRequiredGb,
  quantization: m.quantization,
  huggingFaceUrl: m.huggingFaceUrl,
  isActive: m.isActive,
  isDownloaded: m.isDownloaded,
  downloadProgress: m.downloadProgress,
  recommendedFor: m.recommendedFor,
  paramCount: m.paramCount,
  speed: m.speed,
  quality: m.quality,
});

router.get("/models", async (req, res) => {
  try {
    const models = await db.select().from(gemmaModelsTable);
    return res.json(models.map(formatModel));
  } catch (err) {
    req.log.error({ err }, "Error listing models");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/models/active", async (req, res) => {
  try {
    const models = await db
      .select()
      .from(gemmaModelsTable)
      .where(eq(gemmaModelsTable.isActive, true))
      .limit(1);
    if (models.length === 0) {
      const allModels = await db.select().from(gemmaModelsTable).limit(1);
      if (allModels.length === 0) {
        return res.status(404).json({ error: "No models found" });
      }
      return res.json(formatModel(allModels[0]));
    }
    return res.json(formatModel(models[0]));
  } catch (err) {
    req.log.error({ err }, "Error fetching active model");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/models/active", async (req, res) => {
  const parsed = SetActiveModelBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    await db.update(gemmaModelsTable).set({ isActive: false });

    const updated = await db
      .update(gemmaModelsTable)
      .set({ isActive: true })
      .where(eq(gemmaModelsTable.id, parsed.data.modelId))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Model not found" });
    }
    return res.json(formatModel(updated[0]));
  } catch (err) {
    req.log.error({ err }, "Error setting active model");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
