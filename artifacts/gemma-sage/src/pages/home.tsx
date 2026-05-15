import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { useGetProfile, useListSessions, useGetLearningStreak, useGetAnalyticsSummary, useGetActiveModel, useUpdateProfile } from "@workspace/api-client-react";
import AIOrb from "@/components/ai-orb";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Clock, BookOpen, ChevronRight, Play, Cpu, MessageSquare, Mic, Camera, Star, Zap, Baby, Code, GraduationCap, Gamepad2 } from "lucide-react";
import { format } from "date-fns";

const MODES = [
  { id: "child", label: "Child Mode", icon: Baby, color: "from-pink-500/20 to-yellow-400/20", border: "border-pink-500/30", iconColor: "text-pink-400", desc: "Fun stories & games" },
  { id: "teen", label: "Teen Mode", icon: Gamepad2, color: "from-cyan-500/20 to-blue-500/20", border: "border-cyan-500/30", iconColor: "text-cyan-400", desc: "Fast & motivating" },
  { id: "student", label: "Student Mode", icon: GraduationCap, color: "from-violet-500/20 to-purple-600/20", border: "border-violet-500/30", iconColor: "text-violet-400", desc: "Exam-focused & deep" },
  { id: "pro", label: "Pro Mode", icon: Code, color: "from-emerald-500/20 to-teal-500/20", border: "border-emerald-500/30", iconColor: "text-emerald-400", desc: "Technical & precise" },
];

const XP_LEVELS = [
  { min: 0, max: 100, label: "Beginner", stars: 1 },
  { min: 100, max: 300, label: "Explorer", stars: 2 },
  { min: 300, max: 600, label: "Learner", stars: 3 },
  { min: 600, max: 1000, label: "Scholar", stars: 4 },
  { min: 1000, max: 99999, label: "Master", stars: 5 },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const { data: profile } = useGetProfile();
  const { data: sessions = [] } = useListSessions();
  const { data: streak } = useGetLearningStreak();
  const { data: analytics } = useGetAnalyticsSummary();
  const { data: model } = useGetActiveModel();
  const updateProfile = useUpdateProfile();

  const handleModeChange = (mode: string) => {
    if (profile) {
      updateProfile.mutate({ data: { activeMode: mode } });
      setLocation("/sessions");
    }
  };

  if (!profile) return null;

  const xp = profile.xpPoints ?? 0;
  const level = XP_LEVELS.find(l => xp >= l.min && xp < l.max) || XP_LEVELS[0];
  const nextLevel = XP_LEVELS[XP_LEVELS.indexOf(level) + 1];
  const xpProgress = nextLevel ? ((xp - level.min) / (nextLevel.min - level.min)) * 100 : 100;
  const isChild = profile.activeMode === "child";

  return (
    <div className="max-w-5xl mx-auto px-4 pb-28 md:pb-8 md:p-8 space-y-10">
      {/* Hero Section */}
      <div className="flex flex-col items-center text-center space-y-6 pt-8 md:pt-12">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease: "easeOut" }}>
          <AIOrb className="w-40 h-40 md:w-56 md:h-56" mode={profile.activeMode} pulse />
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
            {isChild ? "Hey " : "Welcome back, "}
            <span className="bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">{profile.name}</span>
            {isChild ? "! 🌟" : ""}
          </h1>
          <p className="mt-3 text-muted-foreground max-w-md mx-auto">
            {isChild ? "Ready for a fun learning adventure today? 🚀" : "Your AI tutor is ready. What shall we explore?"}
          </p>
        </motion.div>

        {/* XP Bar (child mode shows stars) */}
        {isChild && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="w-full max-w-xs bg-card/40 backdrop-blur-md border border-white/8 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: level.stars }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
                <span className="text-sm font-bold text-yellow-400 ml-1">{level.label}</span>
              </div>
              <span className="text-sm font-bold text-primary">{xp} XP</span>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div className="h-full bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full"
                initial={{ width: 0 }} animate={{ width: `${xpProgress}%` }} transition={{ delay: 0.8, duration: 0.8 }} />
            </div>
            {nextLevel && <p className="text-xs text-muted-foreground mt-1.5 text-right">{nextLevel.min - xp} XP to {nextLevel.label}</p>}
          </motion.div>
        )}

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="flex gap-3 flex-wrap justify-center">
          <Button size="lg" className="rounded-full px-8 h-12 text-sm font-semibold shadow-[0_0_30px_rgba(139,92,246,0.3)]" onClick={() => setLocation("/sessions")}>
            <Play className="w-4 h-4 mr-2" fill="currentColor" /> New Chat
          </Button>
          <Button size="lg" variant="outline" className="rounded-full px-6 h-12 text-sm border-white/15 bg-white/5" onClick={() => setLocation("/voice")}>
            <Mic className="w-4 h-4 mr-2" /> Voice Tutor
          </Button>
          <Button size="lg" variant="outline" className="rounded-full px-6 h-12 text-sm border-white/15 bg-white/5" onClick={() => setLocation("/camera")}>
            <Camera className="w-4 h-4 mr-2" /> Camera Learn
          </Button>
        </motion.div>
      </div>

      {/* Stats Row */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: Flame, label: "Day Streak", value: streak?.currentStreak ?? 0, color: "text-orange-400", bg: "from-orange-500/10 to-red-500/10" },
          { icon: Clock, label: "Minutes", value: analytics?.totalMinutes ?? 0, color: "text-blue-400", bg: "from-blue-500/10 to-cyan-500/10" },
          { icon: BookOpen, label: "Sessions", value: analytics?.totalSessions ?? 0, color: "text-green-400", bg: "from-green-500/10 to-emerald-500/10" },
          { icon: Zap, label: "Topics", value: analytics?.topicsExplored ?? 0, color: "text-yellow-400", bg: "from-yellow-500/10 to-orange-500/10" },
        ].map(stat => (
          <Card key={stat.label} className={`bg-gradient-to-br ${stat.bg} backdrop-blur-md border-white/5`}>
            <CardContent className="p-5 flex flex-col items-center text-center">
              <stat.icon className={`w-6 h-6 ${stat.color} mb-2`} />
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Active Model Badge */}
      {model && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card/30 border border-white/5 w-fit mx-auto md:mx-0 backdrop-blur-sm">
          <Cpu className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">{model.name}</span>
          <span className="text-xs text-muted-foreground">· Active Model</span>
          {model.isDownloaded && <span className="text-xs px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/30">Offline</span>}
        </div>
      )}

      {/* Mode Selector */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Learning Mode</h2>
          <span className={`text-sm font-medium capitalize px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20`}>{profile.activeMode} active</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {MODES.map(m => (
            <Card key={m.id}
              className={`bg-gradient-to-br ${m.color} border ${m.border} cursor-pointer hover:scale-[1.02] transition-all duration-200 ${profile.activeMode === m.id ? "ring-1 ring-offset-0 ring-white/20 shadow-lg" : ""}`}
              onClick={() => handleModeChange(m.id)}>
              <CardContent className="p-4">
                <m.icon className={`w-7 h-7 mb-2 ${m.iconColor}`} />
                <h3 className="font-bold text-sm">{m.label}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{m.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent Sessions</h2>
            <Link href="/history" className="text-primary hover:underline text-sm flex items-center gap-1">View all <ChevronRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-2">
            {sessions.slice(0, 4).map(session => (
              <div key={session.id} className="flex items-center justify-between p-4 rounded-2xl bg-card/30 backdrop-blur-sm border border-white/5 hover:bg-card/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{session.topic}</p>
                    <p className="text-xs text-muted-foreground capitalize">{session.mode} · {format(new Date(session.createdAt), "MMM d")}</p>
                  </div>
                </div>
                {session.conversationId && (
                  <Link href={`/chat/${session.conversationId}`}>
                    <Button variant="ghost" size="sm" className="text-xs rounded-xl h-8">Resume</Button>
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
