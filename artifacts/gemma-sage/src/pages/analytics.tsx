import { useGetAnalyticsSummary, useGetLearningStreak, useListSessions } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Flame, Clock, Brain, Target, Award, BookOpen, TrendingUp, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

const STREAK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function Analytics() {
  const { data: summary } = useGetAnalyticsSummary();
  const { data: streak } = useGetLearningStreak();
  const { data: sessions = [] } = useListSessions();

  // Build last 7 days activity
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const day = format(d, "EEE");
    const daySessions = sessions.filter(s => format(new Date(s.createdAt), "yyyy-MM-dd") === format(d, "yyyy-MM-dd"));
    return { day, sessions: daySessions.length, minutes: daySessions.reduce((a, s) => a + (s.durationMinutes || 0), 0) };
  });

  // Mode breakdown
  const modeCounts = sessions.reduce((acc, s) => ({ ...acc, [s.mode]: (acc[s.mode] || 0) + 1 }), {} as Record<string, number>);
  const modeData = Object.entries(modeCounts).map(([mode, count]) => ({ mode, count }));

  const MODE_COLORS: Record<string, string> = {
    child: "#f472b6", teen: "#22d3ee", student: "#a78bfa", pro: "#34d399",
    learn: "#60a5fa", build: "#c084fc", kids: "#4ade80",
  };

  const STATS = [
    { icon: Flame, label: "Day Streak", value: streak?.currentStreak ?? 0, sub: `Best: ${streak?.longestStreak ?? 0}`, color: "text-orange-400", bg: "from-orange-500/10 to-red-500/10" },
    { icon: Clock, label: "Total Minutes", value: summary?.totalMinutes ?? 0, sub: `Today: ${streak?.todayMinutes ?? 0} min`, color: "text-blue-400", bg: "from-blue-500/10 to-cyan-500/10" },
    { icon: Brain, label: "Topics", value: summary?.topicsExplored ?? 0, sub: "Explored", color: "text-violet-400", bg: "from-violet-500/10 to-purple-500/10" },
    { icon: BookOpen, label: "Sessions", value: summary?.totalSessions ?? 0, sub: `Avg rating: ${summary?.averageRating?.toFixed(1) || "—"}`, color: "text-green-400", bg: "from-green-500/10 to-emerald-500/10" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 pb-28 md:pb-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><TrendingUp className="w-6 h-6 text-primary" /> Learning Progress</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Track your growth and streaks</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STATS.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className={`bg-gradient-to-br ${stat.bg} border-white/8 backdrop-blur-md`}>
              <CardContent className="p-4 flex flex-col">
                <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="text-xs font-medium text-foreground/70">{stat.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{stat.sub}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Streak Heatmap */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="bg-card/40 border-white/8 backdrop-blur-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400" /> Weekly Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-1.5">
              {last7.map((day, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full flex flex-col items-center justify-end" style={{ height: 80 }}>
                    <motion.div
                      initial={{ height: 0 }} animate={{ height: `${Math.max(day.sessions > 0 ? 20 : 0, (day.sessions / Math.max(...last7.map(d => d.sessions), 1)) * 80)}px` }}
                      transition={{ delay: 0.3 + i * 0.05, duration: 0.4 }}
                      className="w-full rounded-lg"
                      style={{ background: day.sessions > 0 ? "linear-gradient(to top, rgb(139,92,246), rgb(167,139,250))" : "rgba(255,255,255,0.05)" }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{day.day}</span>
                  {day.sessions > 0 && <span className="text-[10px] text-primary font-medium">{day.sessions}</span>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Mode Breakdown */}
      {modeData.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="bg-card/40 border-white/8 backdrop-blur-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" /> Mode Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={modeData} barSize={28}>
                  <XAxis dataKey="mode" axisLine={false} tickLine={false} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ background: "rgba(15,10,30,0.9)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
                    formatter={(val) => [`${val} sessions`, "Count"]} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {modeData.map((entry, i) => (
                      <Cell key={i} fill={MODE_COLORS[entry.mode] || "#a78bfa"} fillOpacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="bg-card/40 border-white/8 backdrop-blur-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-400" /> Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {sessions.slice(0, 8).map(session => (
                <div key={session.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-sm font-medium">{session.topic}</p>
                    <p className="text-xs text-muted-foreground capitalize">{session.mode} · {format(new Date(session.createdAt), "MMM d, yyyy")}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {session.durationMinutes && (
                      <span className="text-xs text-muted-foreground">{session.durationMinutes}m</span>
                    )}
                    {session.rating && (
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: session.rating }).map((_, i) => (
                          <Award key={i} className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {sessions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
          <TrendingUp className="w-12 h-12 text-primary/20" />
          <p className="text-muted-foreground">No sessions yet. Start learning to see your progress!</p>
        </div>
      )}
    </div>
  );
}
