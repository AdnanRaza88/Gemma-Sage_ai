import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useCreateProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, ArrowRight, Code, Gamepad2, GraduationCap, Baby, Globe, Target, Trophy } from "lucide-react";

const STEPS = ["identity", "mode", "goal", "language"] as const;
type Step = typeof STEPS[number];

const MODES = [
  { id: "child", label: "Child", sub: "Ages 6–12", icon: Baby, color: "from-pink-500 to-yellow-400", glow: "shadow-pink-500/30", desc: "Stories, games & rewards" },
  { id: "teen", label: "Teen", sub: "Ages 13–17", icon: Gamepad2, color: "from-cyan-500 to-blue-500", glow: "shadow-cyan-500/30", desc: "Modern, fast & motivating" },
  { id: "student", label: "Student", sub: "College / Exam", icon: GraduationCap, color: "from-violet-500 to-purple-600", glow: "shadow-violet-500/30", desc: "Focused & exam-ready" },
  { id: "pro", label: "Pro", sub: "Professional", icon: Code, color: "from-emerald-500 to-teal-500", glow: "shadow-emerald-500/30", desc: "Technical & precise" },
];

const SCHOOL_LEVELS = ["Primary", "Middle School", "High School", "Undergraduate", "Postgraduate", "Self-learning"];

const LANGUAGES = [
  { id: "english", label: "English", flag: "🇬🇧" },
  { id: "hindi", label: "Hindi / हिंदी", flag: "🇮🇳" },
  { id: "hinglish", label: "Hinglish", flag: "🇮🇳" },
  { id: "spanish", label: "Spanish", flag: "🇪🇸" },
  { id: "french", label: "French", flag: "🇫🇷" },
  { id: "arabic", label: "Arabic", flag: "🇸🇦" },
  { id: "mandarin", label: "Mandarin", flag: "🇨🇳" },
  { id: "japanese", label: "Japanese", flag: "🇯🇵" },
];

const GOALS = [
  { id: "exam-prep", label: "Exam Prep", icon: "📝" },
  { id: "coding", label: "Learn to Code", icon: "💻" },
  { id: "science", label: "Science & Math", icon: "🔬" },
  { id: "language", label: "Languages", icon: "🌍" },
  { id: "general", label: "Curiosity", icon: "🧠" },
  { id: "skills", label: "Pro Skills", icon: "🚀" },
];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>("identity");
  const [form, setForm] = useState({
    name: "", age: "", gender: "", mode: "",
    schoolLevel: "", learningGoal: "", language: "english", learningStyle: "visual",
  });
  const createProfile = useCreateProfile();
  const stepIndex = STEPS.indexOf(step);

  const next = () => { const n = STEPS[stepIndex + 1]; if (n) setStep(n); };
  const canNext = () => {
    if (step === "identity") return form.name.trim().length > 0;
    if (step === "mode") return form.mode !== "";
    return true;
  };

  const handleSubmit = async () => {
    await createProfile.mutateAsync({
      data: {
        name: form.name.trim(),
        age: form.age ? parseInt(form.age) : null,
        gender: form.gender || null,
        learningStyle: form.learningStyle,
        preferredLanguage: form.language,
        activeMode: form.mode || "student",
        schoolLevel: form.schoolLevel || null,
        learningGoal: form.learningGoal || null,
      }
    });
    setLocation("/home");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/6 rounded-full blur-3xl" />
        <div className="absolute top-3/4 left-1/2 w-64 h-64 bg-violet-500/8 rounded-full blur-3xl" />
      </div>

      <div className="flex gap-2 mb-8 z-10">
        {STEPS.map((s, i) => (
          <div key={s} className={`h-1.5 rounded-full transition-all duration-500 ${i === stepIndex ? "w-8 bg-primary" : i < stepIndex ? "w-4 bg-primary/50" : "w-4 bg-white/10"}`} />
        ))}
      </div>

      <div className="w-full max-w-lg z-10">
        <AnimatePresence mode="wait">
          {step === "identity" && (
            <motion.div key="identity" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="space-y-6">
              <div className="flex flex-col items-center space-y-4 mb-8">
                <div className="relative w-28 h-28">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-400 via-purple-500 to-blue-500 opacity-60 blur-xl animate-pulse" />
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-400 via-purple-500 to-blue-500 shadow-[0_0_60px_rgba(139,92,246,0.7)]">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-tl from-transparent via-white/10 to-white/30" />
                  </div>
                  <Sparkles className="absolute inset-0 m-auto w-10 h-10 text-white/80" />
                </div>
                <div className="text-center">
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">Welcome to Gemma-Sage</h1>
                  <p className="text-muted-foreground mt-1 text-sm">Your emotionally intelligent AI learning companion</p>
                </div>
              </div>

              <div className="bg-card/40 backdrop-blur-xl border border-white/8 rounded-3xl p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground/80">What should I call you?</label>
                  <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name..." className="bg-background/50 border-white/10 rounded-xl h-12 text-base"
                    onKeyDown={e => e.key === "Enter" && canNext() && next()} autoFocus />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/80">Age <span className="text-muted-foreground">(optional)</span></label>
                    <Input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })}
                      placeholder="Age" className="bg-background/50 border-white/10 rounded-xl h-12" min="5" max="100" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/80">Gender <span className="text-muted-foreground">(optional)</span></label>
                    <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}
                      className="w-full h-12 rounded-xl bg-background/50 border border-white/10 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50">
                      <option value="">Select</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="non-binary">Non-binary</option>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                    </select>
                  </div>
                </div>
              </div>
              <Button onClick={next} disabled={!canNext()} size="lg" className="w-full h-14 rounded-2xl text-base font-semibold shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                Continue <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </motion.div>
          )}

          {step === "mode" && (
            <motion.div key="mode" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-bold">Hi {form.name}! 👋</h2>
                <p className="text-muted-foreground text-sm mt-1">Choose your learning personality</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {MODES.map(m => (
                  <button key={m.id} onClick={() => setForm({ ...form, mode: m.id })}
                    className={`relative rounded-2xl p-5 text-left transition-all duration-200 border ${form.mode === m.id ? `bg-gradient-to-br ${m.color} border-transparent shadow-xl ${m.glow}` : "bg-card/40 border-white/8 hover:border-white/20 backdrop-blur-md"}`}>
                    <m.icon className={`w-7 h-7 mb-3 ${form.mode === m.id ? "text-white" : "text-muted-foreground"}`} />
                    <div className={`font-bold ${form.mode === m.id ? "text-white" : ""}`}>{m.label}</div>
                    <div className={`text-xs mt-0.5 ${form.mode === m.id ? "text-white/80" : "text-muted-foreground"}`}>{m.sub}</div>
                    <div className={`text-xs mt-1.5 ${form.mode === m.id ? "text-white/70" : "text-muted-foreground/60"}`}>{m.desc}</div>
                  </button>
                ))}
              </div>
              {form.mode && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                  <p className="text-sm text-muted-foreground">Education level</p>
                  <div className="flex flex-wrap gap-2">
                    {SCHOOL_LEVELS.map(l => (
                      <button key={l} onClick={() => setForm({ ...form, schoolLevel: l })}
                        className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${form.schoolLevel === l ? "bg-primary text-primary-foreground border-transparent" : "border-white/10 text-muted-foreground hover:border-white/30"}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
              <Button onClick={next} disabled={!canNext()} size="lg" className="w-full h-14 rounded-2xl text-base font-semibold shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                Continue <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </motion.div>
          )}

          {step === "goal" && (
            <motion.div key="goal" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-bold flex items-center justify-center gap-2"><Target className="w-6 h-6 text-primary" /> What's your main goal?</h2>
                <p className="text-muted-foreground text-sm mt-1">I'll personalize everything around it</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {GOALS.map(g => (
                  <button key={g.id} onClick={() => setForm({ ...form, learningGoal: g.id })}
                    className={`rounded-2xl p-4 text-left border transition-all ${form.learningGoal === g.id ? "bg-primary/20 border-primary/50 shadow-lg shadow-primary/10" : "bg-card/40 border-white/8 hover:border-white/20 backdrop-blur-md"}`}>
                    <div className="text-2xl mb-2">{g.icon}</div>
                    <div className={`text-sm font-medium ${form.learningGoal === g.id ? "text-primary" : ""}`}>{g.label}</div>
                  </button>
                ))}
              </div>
              <Button onClick={next} size="lg" className="w-full h-14 rounded-2xl text-base font-semibold shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                {form.learningGoal ? "Continue" : "Skip"} <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </motion.div>
          )}

          {step === "language" && (
            <motion.div key="language" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-bold flex items-center justify-center gap-2"><Globe className="w-6 h-6 text-primary" /> Preferred language</h2>
                <p className="text-muted-foreground text-sm mt-1">I'll respond in your language</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGES.map(l => (
                  <button key={l.id} onClick={() => setForm({ ...form, language: l.id })}
                    className={`rounded-2xl p-4 flex items-center gap-3 border transition-all ${form.language === l.id ? "bg-primary/20 border-primary/50" : "bg-card/40 border-white/8 hover:border-white/20 backdrop-blur-md"}`}>
                    <span className="text-xl">{l.flag}</span>
                    <span className={`text-sm font-medium ${form.language === l.id ? "text-primary" : ""}`}>{l.label}</span>
                  </button>
                ))}
              </div>
              <div className="bg-gradient-to-br from-primary/10 to-violet-600/10 rounded-2xl p-4 border border-primary/20 flex items-start gap-3">
                <Trophy className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">All set, {form.name}!</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Personalized for <span className="text-primary font-medium">{MODES.find(m => m.id === form.mode)?.label || "you"}</span> mode. Let's begin your journey.</p>
                </div>
              </div>
              <Button onClick={handleSubmit} disabled={createProfile.isPending} size="lg"
                className="w-full h-14 rounded-2xl text-base font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-[0_0_40px_rgba(139,92,246,0.4)]">
                {createProfile.isPending ? "Setting up..." : "Launch Gemma-Sage"} <Sparkles className="ml-2 w-5 h-5" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
