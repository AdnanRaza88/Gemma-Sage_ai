import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateGeminiConversation, useCreateSession, useGetProfile } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, Code, Palette, Sparkles, Loader2 } from "lucide-react";

export default function Sessions() {
  const [, setLocation] = useLocation();
  const { data: profile } = useGetProfile();
  const createConversation = useCreateGeminiConversation();
  const createSession = useCreateSession();

  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState(profile?.activeMode || "learn");

  const handleSubmit = async () => {
    if (!topic.trim()) return;

    try {
      const conv = await createConversation.mutateAsync({
        data: { title: topic, mode }
      });

      await createSession.mutateAsync({
        data: { topic, mode, conversationId: conv.id }
      });

      setLocation(`/chat/${conv.id}`);
    } catch (error) {
      console.error("Failed to start session", error);
    }
  };

  const suggestions = {
    learn: ["Quantum Physics basics", "History of Rome", "How vaccines work"],
    build: ["React state management", "Python web scraper", "REST API design"],
    kids: ["Why is the sky blue?", "Dinosaurs facts", "How do airplanes fly?"]
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pt-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-serif font-bold mb-4">Start a New Journey</h1>
        <p className="text-muted-foreground text-lg">What would you like to explore today?</p>
      </div>

      <div className="space-y-8">
        <div className="relative">
          <Input 
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Explain black holes to me..."
            className="h-16 text-lg pl-6 pr-32 rounded-2xl bg-card/50 backdrop-blur-xl border-white/10 shadow-[0_0_30px_rgba(139,92,246,0.1)] focus-visible:ring-primary/50"
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />
          <Button 
            className="absolute right-2 top-2 h-12 px-6 rounded-xl" 
            disabled={!topic.trim() || createConversation.isPending}
            onClick={handleSubmit}
          >
            {createConversation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Sparkles className="w-5 h-5 mr-2" />}
            Begin
          </Button>
        </div>

        <div className="space-y-4">
          <h3 className="text-xl font-serif font-semibold">Select Mode</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { id: "learn", title: "Learn", icon: BookOpen },
              { id: "build", title: "Build", icon: Code },
              { id: "kids", title: "Kids", icon: Palette },
            ].map(m => (
              <Card 
                key={m.id} 
                className={`cursor-pointer transition-all ${mode === m.id ? 'bg-primary/20 border-primary shadow-[0_0_20px_rgba(139,92,246,0.3)]' : 'bg-card/30 border-white/5 hover:border-white/20'}`}
                onClick={() => setMode(m.id)}
              >
                <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                  <m.icon className={`w-8 h-8 ${mode === m.id ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className="font-bold text-lg">{m.title}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xl font-serif font-semibold">Suggested Topics</h3>
          <div className="flex flex-wrap gap-3">
            {suggestions[mode as keyof typeof suggestions]?.map(s => (
              <Button key={s} variant="outline" className="rounded-full bg-card/30 border-white/10" onClick={() => setTopic(s)}>
                {s}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}