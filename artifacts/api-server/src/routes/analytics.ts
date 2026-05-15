import { Router } from "express";
import { db } from "@workspace/db";
import { learningSessionsTable, conversations as conversationsTable } from "@workspace/db";
import { sql, count, max } from "drizzle-orm";

const router = Router();

router.get("/analytics/summary", async (req, res) => {
  try {
    const [sessionResult] = await db
      .select({
        totalSessions: count(),
        totalMinutes: sql<number>`COALESCE(SUM(${learningSessionsTable.durationMinutes}), 0)`,
        averageRating: sql<number | null>`AVG(${learningSessionsTable.rating})`,
        topicsExplored: sql<number>`COUNT(DISTINCT ${learningSessionsTable.topic})`,
        favoriteMode: sql<string>`MODE() WITHIN GROUP (ORDER BY ${learningSessionsTable.mode})`,
      })
      .from(learningSessionsTable);

    const [convResult] = await db
      .select({ totalConversations: count() })
      .from(conversationsTable);

    return res.json({
      totalSessions: Number(sessionResult?.totalSessions ?? 0),
      totalMinutes: Number(sessionResult?.totalMinutes ?? 0),
      totalConversations: Number(convResult?.totalConversations ?? 0),
      favoriteMode: sessionResult?.favoriteMode ?? "learn",
      averageRating: sessionResult?.averageRating ? Number(sessionResult.averageRating) : null,
      topicsExplored: Number(sessionResult?.topicsExplored ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching analytics summary");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/analytics/streak", async (req, res) => {
  try {
    const sessions = await db
      .select({ createdAt: learningSessionsTable.createdAt, durationMinutes: learningSessionsTable.durationMinutes })
      .from(learningSessionsTable)
      .orderBy(learningSessionsTable.createdAt);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let todayMinutes = 0;
    const dailySet = new Set<string>();
    for (const s of sessions) {
      const d = new Date(s.createdAt);
      d.setHours(0, 0, 0, 0);
      const key = d.toISOString().slice(0, 10);
      dailySet.add(key);
      if (d.getTime() === today.getTime()) {
        todayMinutes += s.durationMinutes ?? 0;
      }
    }

    const days = Array.from(dailySet).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let streak = 0;
    let prevDate: Date | null = null;

    for (const day of days) {
      const d = new Date(day);
      if (prevDate) {
        const diff = (d.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          streak++;
        } else {
          streak = 1;
        }
      } else {
        streak = 1;
      }
      if (streak > longestStreak) longestStreak = streak;
      prevDate = d;
    }

    const todayKey = today.toISOString().slice(0, 10);
    if (dailySet.has(todayKey)) {
      currentStreak = streak;
    } else {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = yesterday.toISOString().slice(0, 10);
      currentStreak = dailySet.has(yesterdayKey) ? streak : 0;
    }

    const lastSession = sessions.length > 0 ? sessions[sessions.length - 1] : null;

    return res.json({
      currentStreak,
      longestStreak,
      lastActiveDate: lastSession ? lastSession.createdAt.toISOString() : null,
      todayMinutes,
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching streak");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
