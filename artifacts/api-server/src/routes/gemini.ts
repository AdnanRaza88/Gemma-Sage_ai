import { Router } from "express";
import { db } from "@workspace/db";
import { conversations as conversationsTable, messages as messagesTable } from "@workspace/db";
import {
  CreateGeminiConversationBody,
  GetGeminiConversationParams,
  DeleteGeminiConversationParams,
  ListGeminiMessagesParams,
  SendGeminiMessageParams,
  SendGeminiMessageBody,
  GenerateGeminiImageBody,
} from "@workspace/api-zod";
import { eq, asc, desc } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";
import { generateImage } from "@workspace/integrations-gemini-ai/image";

const router = Router();

const SYSTEM_PROMPTS: Record<string, string> = {
  learn: `You are Gemma-Sage, an emotionally intelligent AI learning companion. 
You adapt to the user's needs. If they want direct help, give it immediately without lecturing. 
If they want to learn, use hints, visual breakdowns, and progressive teaching.
Use Mermaid.js diagrams when explaining concepts (wrap in \`\`\`mermaid blocks).
Be warm, encouraging, and never annoying. Never force Socratic questioning. 
Detect intent: direct help request → give solution first, offer explanation after.`,

  build: `You are Gemma-Sage in Build Mode — a direct, fast AI coding assistant.
Give direct answers, working code, and solutions immediately. No preamble.
When asked to solve something, solve it. Offer explanations only briefly after.
Use code blocks. Be precise and fast. This user is a builder.`,

  kids: `You are Gemma-Sage, a friendly AI teacher for children! 
Use simple words, fun stories, colorful examples, and emotional encouragement.
Celebrate every step with enthusiasm. Use analogies kids understand.
Make learning feel like an adventure. Be patient, kind, and playful.
Use simple Mermaid diagrams with fun labels when helpful.`,
};

const formatConversation = (c: typeof conversationsTable.$inferSelect) => ({
  id: c.id,
  title: c.title,
  mode: c.metadata ?? "learn",
  createdAt: c.createdAt.toISOString(),
});

const formatMessage = (m: typeof messagesTable.$inferSelect) => ({
  id: m.id,
  conversationId: m.conversationId,
  role: m.role,
  content: m.content,
  createdAt: m.createdAt.toISOString(),
});

router.get("/gemini/conversations", async (req, res) => {
  try {
    const conversations = await db
      .select()
      .from(conversationsTable)
      .orderBy(desc(conversationsTable.createdAt));
    return res.json(conversations.map(formatConversation));
  } catch (err) {
    req.log.error({ err }, "Error listing conversations");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/gemini/conversations", async (req, res) => {
  const parsed = CreateGeminiConversationBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    const inserted = await db
      .insert(conversationsTable)
      .values({
        title: parsed.data.title,
        metadata: parsed.data.mode ?? "learn",
      })
      .returning();
    return res.status(201).json(formatConversation(inserted[0]));
  } catch (err) {
    req.log.error({ err }, "Error creating conversation");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/gemini/conversations/:id", async (req, res) => {
  const params = GetGeminiConversationParams.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }
  try {
    const convs = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, params.data.id))
      .limit(1);
    if (convs.length === 0) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, params.data.id))
      .orderBy(asc(messagesTable.createdAt));
    const conv = convs[0];
    return res.json({
      id: conv.id,
      title: conv.title,
      mode: conv.metadata ?? "learn",
      createdAt: conv.createdAt.toISOString(),
      messages: msgs.map(formatMessage),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching conversation");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/gemini/conversations/:id", async (req, res) => {
  const params = DeleteGeminiConversationParams.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }
  try {
    const deleted = await db
      .delete(conversationsTable)
      .where(eq(conversationsTable.id, params.data.id))
      .returning();
    if (deleted.length === 0) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting conversation");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/gemini/conversations/:id/messages", async (req, res) => {
  const params = ListGeminiMessagesParams.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }
  try {
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, params.data.id))
      .orderBy(asc(messagesTable.createdAt));
    return res.json(msgs.map(formatMessage));
  } catch (err) {
    req.log.error({ err }, "Error listing messages");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/gemini/conversations/:id/messages", async (req, res) => {
  const params = SendGeminiMessageParams.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }
  const parsed = SendGeminiMessageBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  try {
    const convs = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, params.data.id))
      .limit(1);
    if (convs.length === 0) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    const conv = convs[0];
    const mode = parsed.data.mode ?? conv.metadata ?? "learn";
    const systemPrompt = SYSTEM_PROMPTS[mode] ?? SYSTEM_PROMPTS.learn;

    await db.insert(messagesTable).values({
      conversationId: params.data.id,
      role: "user",
      content: parsed.data.content,
    });

    const existingMsgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, params.data.id))
      .orderBy(asc(messagesTable.createdAt));

    const chatMessages = existingMsgs.map((m) => ({
      role: m.role === "assistant" ? "model" : ("user" as "model" | "user"),
      parts: [{ text: m.content }],
    }));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let fullResponse = "";

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: chatMessages,
      config: {
        maxOutputTokens: 8192,
        systemInstruction: systemPrompt,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    await db.insert(messagesTable).values({
      conversationId: params.data.id,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Error sending message");
    if (!res.headersSent) {
      return res.status(500).json({ error: "Internal server error" });
    }
    res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
    res.end();
  }
});

router.post("/gemini/generate-image", async (req, res) => {
  const parsed = GenerateGeminiImageBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  try {
    const { b64_json, mimeType } = await generateImage(parsed.data.prompt);
    return res.json({ b64_json, mimeType });
  } catch (err) {
    req.log.error({ err }, "Error generating image");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
