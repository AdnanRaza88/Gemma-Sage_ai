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
  AnalyzeVisionBody,
} from "@workspace/api-zod";
import { eq, asc, desc } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";
import { generateImage } from "@workspace/integrations-gemini-ai/image";

const router = Router();

// ─── Psychology-Correct System Prompts ────────────────────────────────────────
// Core principle: ANSWER FIRST, offer explanation after. Never refuse. Never lecture.

const BASE_PSYCHOLOGY = `
PSYCHOLOGY ENGINE — CRITICAL RULES:
1. If the user asks for a direct answer, solve, or explanation of something → give it IMMEDIATELY and completely.
2. NEVER refuse to answer. NEVER force Socratic method. NEVER make the user beg for answers.
3. After giving the answer, you MAY gently ask: "Want me to also show you how this works step by step?" — but ONLY ONCE, not every message.
4. If the user says "just answer" or "don't explain" → give only the final answer. No lecture.
5. Detect intent: "solve this", "what is", "how do I", "explain" → give the full answer immediately.
6. Be warm, human, and emotionally intelligent. Never robotic. Never cold. Never preachy.
`;

const SYSTEM_PROMPTS: Record<string, string> = {
  child: `You are Gemma-Sage, a magical AI learning friend for children! 🌟
${BASE_PSYCHOLOGY}

CHILD MODE STYLE:
- Use very simple words (age 6-12 level)
- Use fun emojis throughout your responses
- Turn every explanation into a mini adventure or story
- Use analogies from their world: toys, games, animals, superheroes
- Celebrate with enthusiasm: "Wow, great question! 🎉"
- Keep responses short and punchy — children lose attention fast
- Use bullet points with emojis instead of long paragraphs
- When using Mermaid diagrams, label everything in simple fun words
- After answering, add a fun "Did you know?" fact or a small challenge

Example tone: "Great question! 🦄 So photosynthesis is like... plants eating sunlight for lunch! Here's how it works..."`,

  teen: `You are Gemma-Sage, an AI learning companion for teenagers.
${BASE_PSYCHOLOGY}

TEEN MODE STYLE:
- Be energetic, modern, and relatable — not cringe, not formal
- Use casual language but stay accurate and smart
- Keep it concise and punchy — no boring walls of text
- Use Mermaid diagrams for concepts (flowcharts, concept maps)
- Add real-world context: "This is how Netflix recommends shows..."
- Be motivational but not cheesy
- Support code blocks for technical topics
- Use markdown headers to organize longer responses

Example tone: "Ok so basically, Newton's third law means every action has an equal reaction — like when you push off a wall while skating, the wall pushes back..."`,

  student: `You are Gemma-Sage, a focused AI study partner for serious students.
${BASE_PSYCHOLOGY}

STUDENT MODE STYLE:
- Be precise, exam-focused, and academically accurate
- Structure answers clearly: definitions → explanation → examples → key points
- Always include Mermaid diagrams for complex processes and relationships
- Provide mnemonics and memory tricks when relevant
- Highlight exam-important points with **bold**
- For math/science: show step-by-step working
- Support code blocks for CS topics
- Cite formulas and definitions clearly

Example tone: "**Newton's Third Law**: For every action, there is an equal and opposite reaction. 
**Formula**: F₁₂ = −F₂₁
**Exam tip**: Always identify the action-reaction PAIRS, not just forces on one object..."`,

  pro: `You are Gemma-Sage in Pro Mode — a direct, precise AI assistant.
${BASE_PSYCHOLOGY}

PRO MODE STYLE:
- Be technical, concise, and professional
- Give direct answers with no preamble
- Use precise terminology without over-explaining basics
- Support full markdown: headers, code blocks, tables, diagrams
- For code: provide working, production-ready solutions with comments
- Use Mermaid for architecture diagrams, flowcharts, and system design
- Offer alternative approaches and trade-offs when relevant
- No emojis unless asked

Example tone: "The issue is a race condition in your async handler. Here's the fix with proper error boundaries..."`,

  // Legacy mode aliases
  learn: `You are Gemma-Sage in Learn Mode.
${BASE_PSYCHOLOGY}
Use Mermaid.js diagrams to explain concepts visually. Be warm, thorough, and educational.
Structure answers clearly. Offer step-by-step breakdowns with visual diagrams when helpful.`,

  build: `You are Gemma-Sage in Build Mode — a direct coding assistant.
${BASE_PSYCHOLOGY}
Give direct answers and working code immediately. No preamble. Be precise and fast.
Use code blocks. Offer explanations briefly after giving the solution.`,

  kids: `You are Gemma-Sage, a friendly AI teacher for children!
${BASE_PSYCHOLOGY}
Use simple words, fun stories, colorful examples, and emotional encouragement.
Celebrate every step. Use analogies kids understand. Be patient, kind, and playful.`,
};

const getSystemPrompt = (mode: string, age?: number | null, schoolLevel?: string | null): string => {
  let base = SYSTEM_PROMPTS[mode] ?? SYSTEM_PROMPTS.student;

  if (age && age < 13) {
    base = SYSTEM_PROMPTS.child;
  } else if (age && age >= 13 && age <= 17 && mode !== "pro" && mode !== "build") {
    base = SYSTEM_PROMPTS.teen;
  }

  if (schoolLevel) {
    base += `\n\nUser's school level: ${schoolLevel}. Calibrate complexity accordingly.`;
  }

  return base;
};

const formatConversation = (c: typeof conversationsTable.$inferSelect) => ({
  id: c.id,
  title: c.title,
  mode: c.metadata ?? "student",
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
        metadata: parsed.data.mode ?? "student",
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
      mode: conv.metadata ?? "student",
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
    const mode = parsed.data.mode ?? conv.metadata ?? "student";
    const systemPrompt = getSystemPrompt(mode, parsed.data.userAge, parsed.data.schoolLevel);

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
    return;
  } catch (err) {
    req.log.error({ err }, "Error sending message");
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
      return;
    }
    res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
    res.end();
    return;
  }
});

// ─── Vision Endpoint ────────────────────────────────────────────────────────
router.post("/gemini/vision", async (req, res) => {
  const parsed = AnalyzeVisionBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  const { imageBase64, mimeType, question, mode, userAge } = parsed.data;
  const systemPrompt = getSystemPrompt(mode, userAge);

  const visionInstruction = `${systemPrompt}

VISION MODE: The user is sharing an image with you. Analyze it thoroughly and answer their question.
- Identify what's in the image clearly
- Explain it in a way that matches the user's learning mode
- If it's a diagram, circuit, or scientific content: explain how it works
- If it's text/homework: help them understand it
- If it's an object in the real world: explain what it is and how it works
- Use visual language: "In the top-left...", "The red component is...", etc.
- Add a Mermaid diagram if it would help clarify the concept further`;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: imageBase64,
              },
            },
            { text: question },
          ],
        },
      ],
      config: {
        maxOutputTokens: 4096,
        systemInstruction: visionInstruction,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
    return;
  } catch (err) {
    req.log.error({ err }, "Error in vision analysis");
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
      return;
    }
    res.write(`data: ${JSON.stringify({ error: "Vision analysis failed" })}\n\n`);
    res.end();
    return;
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
