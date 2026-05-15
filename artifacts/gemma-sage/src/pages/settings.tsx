import { useState, useEffect } from "react";
import { useGetProfile, useUpdateProfile } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Save, Brain, Mic2, Palette, User, GraduationCap, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

const MODES = [
  { id: "child", label: "Child", color: "from-pink-500 to-yellow-400" },
  { id: "teen", label: "Teen", color: "from-cyan-500 to-blue-500" },
  { id: "student", label: "Student", color: "from-violet-500 to-purple-600" },
  { id: "pro", label: "Pro", color: "from-emerald-500 to-teal-500" },
];

const LANGUAGES = [
  { id: "english", label: "English", flag: "🇬🇧" },
  { id: "hindi", label: "Hindi", flag: "🇮🇳" },
  { id: "hinglish", label: "Hinglish", flag: "🇮🇳" },
  { id: "spanish", label: "Spanish", flag: "🇪🇸" },
  { id: "french", label: "French", flag: "🇫🇷" },
  { id: "arabic", label: "Arabic", flag: "🇸🇦" },
  { id: "mandarin", label: "Mandarin", flag: "🇨🇳" },
];

const SCHOOL_LEVELS = ["Primary", "Middle School", "High School", "Undergraduate", "Postgraduate", "Self-learning"];

const LEARNING_GOALS = [
  { id: "exam-prep", label: "Exam Preparation", icon: "📝" },
  { id: "coding", label: "Learn to Code", icon: "💻" },
  { id: "science", label: "Science & Math", icon: "🔬" },
  { id: "language", label: "Language Learning", icon: "🌍" },
  { id: "general", label: "General Curiosity", icon: "🧠" },
  { id: "skills", label: "Professional Skills", icon: "🚀" },
];

export default function Settings() {
  const { data: profile } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "", age: "", gender: "",
    learningStyle: "", preferredLanguage: "", activeMode: "",
    schoolLevel: "", learningGoal: "",
  });

  const [aiSettings] = useState({ temperature: 0.7, contextSize: 4096, topP: 0.9, repeatPenalty: 1.1 });
  const [voiceSettings, setVoiceSettings] = useState({ speed: 0.95, pitch: 1.0, autoSpeak: false });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        age: profile.age?.toString() || "",
        gender: profile.gender || "",
        learningStyle: profile.learningStyle || "",
        preferredLanguage: profile.preferredLanguage || "",
        activeMode: profile.activeMode || "",
        schoolLevel: profile.schoolLevel || "",
        learningGoal: profile.learningGoal || "",
      });
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate({
      data: {
        ...formData,
        age: formData.age ? parseInt(formData.age) : null,
        gender: formData.gender || null,
        schoolLevel: formData.schoolLevel || null,
        learningGoal: formData.learningGoal || null,
      }
    }, {
      onSuccess: () => toast({ title: "Settings saved", description: "Your profile has been updated." }),
    });
  };

  if (!profile) return null;

  const set = (key: string, val: string) => setFormData(prev => ({ ...prev, [key]: val }));

  const SectionCard = ({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) => (
    <Card className="bg-card/40 backdrop-blur-md border-white/8">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-6 pb-28 md:pb-12 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Personalize your learning experience</p>
      </div>

      {/* Profile Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <SectionCard icon={User} title="Profile">
          <div className="flex items-center gap-4 pb-2">
            <Avatar className="w-16 h-16 border-2 border-primary/20">
              <AvatarFallback className="text-xl bg-primary/10 text-primary">{formData.name.charAt(0)?.toUpperCase() || "U"}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{formData.name || "Your name"}</p>
              <p className="text-xs text-muted-foreground capitalize">{formData.activeMode} Mode · {profile.xpPoints} XP</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input value={formData.name} onChange={e => set("name", e.target.value)} className="bg-background/50 border-white/10 rounded-xl h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Age</Label>
              <Input type="number" value={formData.age} onChange={e => set("age", e.target.value)} className="bg-background/50 border-white/10 rounded-xl h-10" min="5" max="100" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Gender</Label>
              <select value={formData.gender} onChange={e => set("gender", e.target.value)}
                className="w-full h-10 rounded-xl bg-background/50 border border-white/10 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="non-binary">Non-binary</option>
                <option value="prefer-not-to-say">Prefer not to say</option>
              </select>
            </div>
          </div>
        </SectionCard>
      </motion.div>

      {/* Learning Mode */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <SectionCard icon={GraduationCap} title="Learning Mode">
          <div className="grid grid-cols-2 gap-2">
            {MODES.map(m => (
              <button key={m.id} onClick={() => set("activeMode", m.id)}
                className={`rounded-xl p-3 text-left border transition-all text-sm ${formData.activeMode === m.id ? `bg-gradient-to-br ${m.color} border-transparent text-white font-medium` : "border-white/8 bg-background/30 text-muted-foreground hover:border-white/20"}`}>
                {m.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">School / Education Level</Label>
            <div className="flex flex-wrap gap-2">
              {SCHOOL_LEVELS.map(l => (
                <button key={l} onClick={() => set("schoolLevel", l)}
                  className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${formData.schoolLevel === l ? "bg-primary/20 border-primary/40 text-primary" : "border-white/10 text-muted-foreground hover:border-white/25"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Learning Goal</Label>
            <div className="grid grid-cols-2 gap-2">
              {LEARNING_GOALS.map(g => (
                <button key={g.id} onClick={() => set("learningGoal", g.id)}
                  className={`px-3 py-2 rounded-xl text-xs border transition-all flex items-center gap-2 ${formData.learningGoal === g.id ? "bg-primary/15 border-primary/40 text-primary" : "border-white/8 text-muted-foreground hover:border-white/20"}`}>
                  <span>{g.icon}</span> {g.label}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>
      </motion.div>

      {/* Language */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <SectionCard icon={Palette} title="Language & Learning Style">
          <div className="space-y-1.5">
            <Label className="text-xs">Preferred Language</Label>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGES.map(l => (
                <button key={l.id} onClick={() => set("preferredLanguage", l.id)}
                  className={`rounded-xl p-2.5 flex items-center gap-2 border text-sm transition-all ${formData.preferredLanguage === l.id ? "bg-primary/15 border-primary/40 text-primary" : "border-white/8 text-muted-foreground hover:border-white/20"}`}>
                  <span>{l.flag}</span> {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Learning Style</Label>
            <div className="flex gap-2 flex-wrap">
              {[
                { id: "visual", label: "Visual 👁️" },
                { id: "auditory", label: "Auditory 🎧" },
                { id: "reading", label: "Reading 📖" },
                { id: "kinesthetic", label: "Hands-on 🔧" },
              ].map(s => (
                <button key={s.id} onClick={() => set("learningStyle", s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${formData.learningStyle === s.id ? "bg-primary/20 border-primary/40 text-primary" : "border-white/10 text-muted-foreground hover:border-white/25"}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>
      </motion.div>

      {/* Voice Settings */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <SectionCard icon={Mic2} title="Voice Settings">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Speech Speed</Label>
                <span className="text-xs text-muted-foreground">{voiceSettings.speed.toFixed(2)}x</span>
              </div>
              <Slider value={[voiceSettings.speed]} min={0.5} max={1.5} step={0.05}
                onValueChange={([v]) => setVoiceSettings(prev => ({ ...prev, speed: v }))}
                className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Pitch</Label>
                <span className="text-xs text-muted-foreground">{voiceSettings.pitch.toFixed(1)}</span>
              </div>
              <Slider value={[voiceSettings.pitch]} min={0.5} max={2.0} step={0.1}
                onValueChange={([v]) => setVoiceSettings(prev => ({ ...prev, pitch: v }))}
                className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary" />
            </div>
            <button onClick={() => {
              const u = new SpeechSynthesisUtterance("Hello! I'm Gemma-Sage, your AI learning companion.");
              u.rate = voiceSettings.speed;
              u.pitch = voiceSettings.pitch;
              window.speechSynthesis.speak(u);
            }} className="text-xs text-primary hover:underline flex items-center gap-1">
              <Mic2 className="w-3 h-3" /> Test voice settings
            </button>
          </div>
        </SectionCard>
      </motion.div>

      {/* AI Settings (informational) */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <SectionCard icon={Brain} title="AI Settings">
          <div className="space-y-3">
            {[
              { label: "Temperature", value: aiSettings.temperature, desc: "Creativity vs. precision" },
              { label: "Context Size", value: aiSettings.contextSize, desc: "Conversation memory length" },
              { label: "Top P", value: aiSettings.topP, desc: "Response diversity" },
              { label: "Repeat Penalty", value: aiSettings.repeatPenalty, desc: "Avoids repetition" },
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <div>
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.desc}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono text-primary">{s.value}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                </div>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">Full AI parameter control available with offline llama.cpp mode.</p>
          </div>
        </SectionCard>
      </motion.div>

      <div className="flex gap-3 pt-2">
        <Button onClick={handleSave} disabled={updateProfile.isPending} className="flex-1 h-12 rounded-2xl font-semibold">
          {updateProfile.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </div>
    </div>
  );
}
