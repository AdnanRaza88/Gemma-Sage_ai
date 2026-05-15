import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { useGetProfile, useListSessions, useGetLearningStreak, useGetAnalyticsSummary, useGetActiveModel, useUpdateProfile } from "@workspace/api-client-react";
import AIOrb from "@/components/ai-orb";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Clock, BookOpen, Code, Palette, ChevronRight, Play, Cpu, MessageSquare } from "lucide-react";
import { format } from "date-fns";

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

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-12 pb-24">
      {/* Header & Orb */}
      <div className="flex flex-col items-center text-center space-y-6 py-12">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1, ease: "easeOut" }}>
          <AIOrb className="w-48 h-48 md:w-64 md:h-64" />
        </motion.div>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
          <h1 className="text-4xl md:text-5xl font-serif font-bold tracking-tight">
            Welcome back, <span className="text-primary">{profile.name}</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            I'm ready when you are. What shall we explore today?
          </p>
        </motion.div>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
          <Button size="lg" className="rounded-full px-8 py-6 text-lg shadow-[0_0_30px_rgba(139,92,246,0.3)] hover:shadow-[0_0_40px_rgba(139,92,246,0.5)] transition-all" onClick={() => setLocation("/sessions")}>
            <Play className="w-5 h-5 mr-2" fill="currentColor" /> Start Session
          </Button>
        </motion.div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Flame className="w-8 h-8 text-orange-500 mb-2" />
            <div className="text-2xl font-bold">{streak?.currentStreak || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Day Streak</div>
          </CardContent>
        </Card>
        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Clock className="w-8 h-8 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">{analytics?.totalMinutes || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Minutes</div>
          </CardContent>
        </Card>
        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <BookOpen className="w-8 h-8 text-green-500 mb-2" />
            <div className="text-2xl font-bold">{analytics?.totalSessions || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Sessions</div>
          </CardContent>
        </Card>
        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Cpu className="w-8 h-8 text-purple-500 mb-2" />
            <div className="text-sm font-bold truncate w-full px-2" title={model?.name || "No model"}>{model?.name || "None"}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Active Model</div>
          </CardContent>
        </Card>
      </div>

      {/* Modes */}
      <div className="space-y-4">
        <h2 className="text-2xl font-serif font-bold">Select Mode</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { id: "learn", title: "Learn", desc: "General education & deep dives", icon: BookOpen, color: "from-blue-500/20 to-cyan-500/20", border: "border-blue-500/30" },
            { id: "build", title: "Build", desc: "Coding, projects & making", icon: Code, color: "from-purple-500/20 to-pink-500/20", border: "border-purple-500/30" },
            { id: "kids", title: "Kids", desc: "Playful, simplified learning", icon: Palette, color: "from-green-500/20 to-emerald-500/20", border: "border-green-500/30" },
          ].map(m => (
            <Card key={m.id} className={`bg-gradient-to-br ${m.color} border ${m.border} cursor-pointer hover:scale-[1.02] transition-transform`} onClick={() => handleModeChange(m.id)}>
              <CardContent className="p-6 relative overflow-hidden">
                <m.icon className="w-12 h-12 mb-4 opacity-80" />
                <h3 className="text-xl font-bold mb-2">{m.title}</h3>
                <p className="text-sm opacity-80">{m.desc}</p>
                <div className={`absolute -right-6 -bottom-6 w-32 h-32 bg-current opacity-10 rounded-full blur-2xl`} />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-serif font-bold">Recent Sessions</h2>
            <Link href="/history" className="text-primary hover:underline text-sm flex items-center">View all <ChevronRight className="w-4 h-4" /></Link>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {sessions.slice(0, 5).map(session => (
              <Card key={session.id} className="bg-card/30 backdrop-blur-sm border-white/5 hover:bg-card/50 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium">{session.topic}</h4>
                      <p className="text-xs text-muted-foreground capitalize">{session.mode} Mode • {format(new Date(session.createdAt), "MMM d, yyyy")}</p>
                    </div>
                  </div>
                  {session.conversationId && (
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/chat/${session.conversationId}`}>Resume</Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}