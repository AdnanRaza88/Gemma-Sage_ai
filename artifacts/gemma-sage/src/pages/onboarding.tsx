import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useCreateProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AIOrb from "@/components/ai-orb";
import { Brain, Sparkles, BookOpen, Rocket, Loader2 } from "lucide-react";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const createProfile = useCreateProfile();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    learningStyle: "",
    preferredLanguage: "english",
    activeMode: "learn",
  });

  const handleNext = () => setStep(s => Math.min(s + 1, 3));
  const handleBack = () => setStep(s => Math.max(s - 1, 1));
  
  const handleSubmit = () => {
    createProfile.mutate({
      data: {
        ...formData,
        age: formData.age ? parseInt(formData.age) : null,
      }
    }, {
      onSuccess: () => setLocation("/home")
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      
      <div className="w-full max-w-2xl relative z-10">
        <div className="flex justify-center mb-12">
          <AIOrb className="w-32 h-32" />
        </div>

        <Card className="bg-card/50 backdrop-blur-xl border-white/10 shadow-2xl overflow-hidden">
          <CardContent className="p-8">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-serif font-bold text-foreground">Welcome to Gemma-Sage</h2>
                    <p className="text-muted-foreground">Let's shape your learning journey.</p>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">What should I call you?</Label>
                      <Input id="name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="bg-background/50" placeholder="Your name" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="age">Age (Optional)</Label>
                        <Input id="age" type="number" value={formData.age} onChange={e => setFormData({ ...formData, age: e.target.value })} className="bg-background/50" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gender">Gender (Optional)</Label>
                        <Select value={formData.gender} onValueChange={v => setFormData({ ...formData, gender: v })}>
                          <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="female">Female</SelectItem>
                            <SelectItem value="non-binary">Non-binary</SelectItem>
                            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <Button className="w-full" size="lg" disabled={!formData.name} onClick={handleNext}>Continue <Sparkles className="w-4 h-4 ml-2" /></Button>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-serif font-bold text-foreground">How do you learn best?</h2>
                    <p className="text-muted-foreground">I'll adapt my teaching style to match.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { id: "visual", icon: Sparkles, title: "Visual", desc: "Diagrams & images" },
                      { id: "auditory", icon: Brain, title: "Auditory", desc: "Listening & speaking" },
                      { id: "reading", icon: BookOpen, title: "Reading", desc: "Text & notes" },
                      { id: "kinesthetic", icon: Rocket, title: "Kinesthetic", desc: "Hands-on practice" },
                    ].map(style => (
                      <button
                        key={style.id}
                        onClick={() => setFormData({ ...formData, learningStyle: style.id })}
                        className={`p-4 rounded-xl border text-left transition-all ${formData.learningStyle === style.id ? "border-primary bg-primary/20 shadow-[0_0_20px_rgba(139,92,246,0.3)]" : "border-white/10 hover:border-white/20 bg-background/50"}`}
                      >
                        <style.icon className={`w-8 h-8 mb-3 ${formData.learningStyle === style.id ? "text-primary" : "text-muted-foreground"}`} />
                        <h3 className="font-semibold">{style.title}</h3>
                        <p className="text-sm text-muted-foreground">{style.desc}</p>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={handleBack}>Back</Button>
                    <Button className="flex-1" disabled={!formData.learningStyle} onClick={handleNext}>Continue</Button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-serif font-bold text-foreground">Final touches</h2>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Preferred Language</Label>
                      <Select value={formData.preferredLanguage} onValueChange={v => setFormData({ ...formData, preferredLanguage: v })}>
                        <SelectTrigger className="bg-background/50"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="english">English</SelectItem>
                          <SelectItem value="spanish">Spanish</SelectItem>
                          <SelectItem value="french">French</SelectItem>
                          <SelectItem value="mandarin">Mandarin</SelectItem>
                          <SelectItem value="japanese">Japanese</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Primary Focus</Label>
                      <Select value={formData.activeMode} onValueChange={v => setFormData({ ...formData, activeMode: v })}>
                        <SelectTrigger className="bg-background/50"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="learn">Learn (General Education)</SelectItem>
                          <SelectItem value="build">Build (Coding & Creation)</SelectItem>
                          <SelectItem value="kids">Kids (Simplified & Playful)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={handleBack}>Back</Button>
                    <Button className="flex-1" onClick={handleSubmit} disabled={createProfile.isPending}>
                      {createProfile.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Start Learning
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}