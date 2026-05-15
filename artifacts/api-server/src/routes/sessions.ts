import { Router } from "express";
import { db } from "@workspace/db";
import { learningSessionsTable } from "@workspace/db";
import { CreateSessionBody, UpdateSessionBody, UpdateSessionParams } from "@workspace/api-zod";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/sessions", async (req, res) => {
  try {
    const sessions = await db
      .select()
      .from(learningSessionsTable)
      .orderBy(desc(learningSessionsTable.createdAt));
    return res.json(
      sessions.map((s) => ({
        id: s.id,
        topic: s.topic,
        mode: s.mode,
        durationMinutes: s.durationMinutes,
        rating: s.rating,
        conversationId: s.conversationId,
        createdAt: s.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Error listing sessions");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/sessions", async (req, res) => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    const inserted = await db
      .insert(learningSessionsTable)
      .values({
        topic: parsed.data.topic,
        mode: parsed.data.mode,
        conversationId: parsed.data.conversationId ?? null,
      })
      .returning();
    const s = inserted[0];
    return res.status(201).json({
      id: s.id,
      topic: s.topic,
      mode: s.mode,
      durationMinutes: s.durationMinutes,
      rating: s.rating,
      conversationId: s.conversationId,
      createdAt: s.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating session");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/sessions/:id", async (req, res) => {
  const params = UpdateSessionParams.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: "Invalid session ID" });
  }
  const parsed = UpdateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    const updated = await db
      .update(learningSessionsTable)
      .set({
        durationMinutes: parsed.data.durationMinutes ?? null,
        rating: parsed.data.rating ?? null,
      })
      .where(eq(learningSessionsTable.id, params.data.id))
      .returning();
    if (updated.length === 0) {
      return res.status(404).json({ error: "Session not found" });
    }
    const s = updated[0];
    return res.json({
      id: s.id,
      topic: s.topic,
      mode: s.mode,
      durationMinutes: s.durationMinutes,
      rating: s.rating,
      conversationId: s.conversationId,
      createdAt: s.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error updating session");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
