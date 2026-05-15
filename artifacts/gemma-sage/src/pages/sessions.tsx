import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateGeminiConversation, useCreateSession, useGetProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { Baby, Code, GraduationCap, Gamepad2, MessageSquare, Loader2, Sparkles } from "lucide-react";

const MODES = [
  { id: "child", label: "Child", icon: Baby, color: "from-pink-500/15 to-yellow-400/15", border: "border-pink-500/25", iconColor: "text-pink-400", desc: "Fun stories, games & rewards ✨" },
  { id: "teen", label: "Teen", icon: Gamepad2, color: "from-cyan-500/15 to-blue-500/15", border: "border-cyan-500/25", iconColor: "text-cyan-400", desc: "Fast, modern & motivating ⚡" },
  { id: "student", label: "Student", icon: GraduationCap, color: "from-violet-500/15 to-purple-600/15", border: "border-violet-500/25", iconColor: "text-violet-400", desc: "Focused & exam-ready 📚" },
  { id: "pro", label: "Pro", icon: Code, color: "from-emerald-500/15 to-teal-500/15", border: "border-emerald-500/25", iconColor: "text-emerald-400", desc: "Technical & precise 🔬" },
];

const QUICK_TOPICS = [
  "Explain a concept to me", "Help me with a coding problem",
  "Quiz me on a topic", "Show me a diagram",
  "Solve a math problem", "Help me write something",
  "Explain like I'm 10", "Give me study tips",
];

export default function Sessions() {
  const [, setLocation] = useLocation();
  const { data: profile } = useGetProfile();
  const createConversation = useCreateGeminiConversation();
  const createSession = useCreateSession();

  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState(profile?.activeMode || "student");
  const [isCreating, setIsCreating] = useState(false);

  const handleStart = async () => {
    if (!topic.trim()) return;
    setIsCreating(true);
    try {
      const conv = await createConversation.mutateAsync({
        data: { title: topic.trim(), mode }
      });
      await createSession.mutateAsync({
        data: { topic: topic.trim(), mode, conversationId: conv.id }
      });
      setLocation(`/chat/${conv.id}`);
    } catch {
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 md:px-8 py-8 pb-28 md:pb-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-1">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
          <MessageSquare className="w-6 h-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">New Learning Session</h1>
        <p className="text-muted-foreground text-sm">What do you want to learn today?</p>
      </motion.div>

      {/* Topic Input */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-3">
        <div className="relative">
          <Input value={topic} onChange={e => setTopic(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleStart()}
            placeholder="What's your topic or question?"
            className="bg-card/40 border-white/10 rounded-2xl h-14 text-base pl-4 pr-12 focus-visible:ring-primary/40" autoFocus />
          {topic && (
            <button onClick={() => setTopic("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              ×
            </button>
          )}
        </div>

        {/* Quick topics */}
        <div className="flex flex-wrap gap-2">
          {QUICK_TOPICS.map(t => (
            <button key={t} onClick={() => setTopic(t)}
              className="px-3 py-1.5 rounded-xl text-xs border border-white/8 text-muted-foreground hover:border-white/25 hover:text-foreground transition-all bg-card/20">
              {t}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Mode selector */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Learning Mode</p>
        <div className="grid grid-cols-2 gap-2">
          {MODES.map(m => (
            <button key={m.id} onClick={() => setMode(m.id)}
              className={`rounded-2xl p-4 text-left border transition-all ${mode === m.id ? `bg-gradient-to-br ${m.color} ${m.border}` : "border-white/8 bg-card/30 hover:border-white/20"}`}>
              <m.icon className={`w-5 h-5 mb-2 ${mode === m.id ? m.iconColor : "text-muted-foreground"}`} />
              <div className={`font-semibold text-sm ${mode === m.id ? m.iconColor : ""}`}>{m.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{m.desc}</div>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Start Button */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <Button onClick={handleStart} disabled={!topic.trim() || isCreating} size="lg"
          className="w-full h-14 rounded-2xl text-base font-semibold shadow-[0_0_30px_rgba(139,92,246,0.25)]">
          {isCreating ? (
            <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Starting...</>
          ) : (
            <><Sparkles className="w-5 h-5 mr-2" /> Start Session</>
          )}
        </Button>
      </motion.div>

      {profile && profile.activeMode !== mode && (
        <p className="text-xs text-center text-muted-foreground">
          Your profile default is <span className="text-primary capitalize">{profile.activeMode}</span> mode.
          This session will use <span className="text-primary capitalize">{mode}</span> mode.
        </p>
      )}
    </div>
  );
}
