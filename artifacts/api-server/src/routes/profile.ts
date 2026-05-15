import { Router } from "express";
import { db } from "@workspace/db";
import { profilesTable } from "@workspace/db";
import {
  CreateProfileBody,
  UpdateProfileBody,
} from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/profile", async (req, res) => {
  try {
    const profiles = await db.select().from(profilesTable).limit(1);
    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }
    const profile = profiles[0];
    return res.json({
      id: profile.id,
      name: profile.name,
      age: profile.age,
      gender: profile.gender,
      learningStyle: profile.learningStyle,
      preferredLanguage: profile.preferredLanguage,
      activeMode: profile.activeMode,
      createdAt: profile.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/profile", async (req, res) => {
  const parsed = CreateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    const existing = await db.select().from(profilesTable).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(profilesTable)
        .set({
          name: parsed.data.name,
          age: parsed.data.age ?? null,
          gender: parsed.data.gender ?? null,
          learningStyle: parsed.data.learningStyle,
          preferredLanguage: parsed.data.preferredLanguage,
          activeMode: parsed.data.activeMode,
        })
        .where(eq(profilesTable.id, existing[0].id))
        .returning();
      const profile = updated[0];
      return res.status(201).json({
        id: profile.id,
        name: profile.name,
        age: profile.age,
        gender: profile.gender,
        learningStyle: profile.learningStyle,
        preferredLanguage: profile.preferredLanguage,
        activeMode: profile.activeMode,
        createdAt: profile.createdAt.toISOString(),
      });
    }
    const inserted = await db
      .insert(profilesTable)
      .values({
        name: parsed.data.name,
        age: parsed.data.age ?? null,
        gender: parsed.data.gender ?? null,
        learningStyle: parsed.data.learningStyle,
        preferredLanguage: parsed.data.preferredLanguage,
        activeMode: parsed.data.activeMode,
      })
      .returning();
    const profile = inserted[0];
    return res.status(201).json({
      id: profile.id,
      name: profile.name,
      age: profile.age,
      gender: profile.gender,
      learningStyle: profile.learningStyle,
      preferredLanguage: profile.preferredLanguage,
      activeMode: profile.activeMode,
      createdAt: profile.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/profile", async (req, res) => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    const existing = await db.select().from(profilesTable).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }
    const updates: Partial<typeof existing[0]> = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.age !== undefined) updates.age = parsed.data.age ?? null;
    if (parsed.data.gender !== undefined) updates.gender = parsed.data.gender ?? null;
    if (parsed.data.learningStyle !== undefined) updates.learningStyle = parsed.data.learningStyle;
    if (parsed.data.preferredLanguage !== undefined) updates.preferredLanguage = parsed.data.preferredLanguage;
    if (parsed.data.activeMode !== undefined) updates.activeMode = parsed.data.activeMode;

    const updated = await db
      .update(profilesTable)
      .set(updates)
      .where(eq(profilesTable.id, existing[0].id))
      .returning();
    const profile = updated[0];
    return res.json({
      id: profile.id,
      name: profile.name,
      age: profile.age,
      gender: profile.gender,
      learningStyle: profile.learningStyle,
      preferredLanguage: profile.preferredLanguage,
      activeMode: profile.activeMode,
      createdAt: profile.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error updating profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
