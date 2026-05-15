import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGetProfile, useCreateGeminiConversation, useGetActiveModel } from "@workspace/api-client-react";
import AIOrb from "@/components/ai-orb";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, PhoneOff, Volume2, Loader2, ChevronDown } from "lucide-react";

type VoiceState = "idle" | "listening" | "processing" | "speaking";

export default function VoicePage() {
  const { data: profile } = useGetProfile();
  const { data: model } = useGetActiveModel();
  const createConversation = useCreateGeminiConversation();

  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [sessionActive, setSessionActive] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [history, setHistory] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [autoListen, setAutoListen] = useState(true);

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setVoiceState("idle");
  }, []);

  const startListening = useCallback(() => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      alert("Your browser doesn't support voice input. Try Chrome.");
      return;
    }
    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = profile?.preferredLanguage === "hindi" ? "hi-IN"
      : profile?.preferredLanguage === "spanish" ? "es-ES"
      : profile?.preferredLanguage === "french" ? "fr-FR"
      : "en-US";

    setTranscript("");
    setVoiceState("listening");

    recognition.onresult = (event: any) => {
      const text = Array.from(event.results as any[]).map((r: any) => r[0].transcript).join("");
      setTranscript(text);
    };

    recognition.onend = async () => {
      if (voiceState === "listening" && transcript.trim()) {
        await sendMessage(transcript.trim());
      } else {
        setVoiceState("idle");
      }
    };

    recognition.onerror = () => setVoiceState("idle");
    recognition.start();
  }, [profile, transcript, voiceState]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    setVoiceState("processing");
    setHistory(prev => [...prev, { role: "user", text }]);

    let convId = conversationId;
    if (!convId) {
      const conv = await createConversation.mutateAsync({
        data: { title: "Voice Session", mode: profile?.activeMode || "student" }
      });
      convId = conv.id;
      setConversationId(convId);
    }

    try {
      const res = await fetch(`/api/gemini/conversations/${convId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text,
          mode: profile?.activeMode || "student",
          userAge: profile?.age ?? null,
          schoolLevel: profile?.schoolLevel ?? null,
        })
      });
      if (!res.body) throw new Error("No body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const line of decoder.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.done) break;
            if (parsed.content) fullText += parsed.content;
          } catch {}
        }
      }

      setResponse(fullText);
      setHistory(prev => [...prev, { role: "ai", text: fullText }]);
      speakResponse(fullText);
    } catch {
      setVoiceState("idle");
    }
  };

  const speakResponse = (text: string) => {
    window.speechSynthesis.cancel();
    setVoiceState("speaking");
    const plain = text.replace(/```[\s\S]*?```/g, "diagram").replace(/[#*_`>]/g, "").trim();
    const utterance = new SpeechSynthesisUtterance(plain.slice(0, 800));
    utterance.rate = 0.95;
    utterance.pitch = profile?.activeMode === "child" ? 1.2 : 1.0;

    if (profile?.preferredLanguage === "hindi") utterance.lang = "hi-IN";
    else if (profile?.preferredLanguage === "spanish") utterance.lang = "es-ES";

    utterance.onend = () => {
      setVoiceState("idle");
      if (autoListen && sessionActive) {
        setTimeout(startListening, 600);
      }
    };
    synthRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const startSession = async () => {
    setSessionActive(true);
    setHistory([]);
    setConversationId(null);
    setTimeout(startListening, 500);
  };

  const endSession = () => {
    window.speechSynthesis.cancel();
    recognitionRef.current?.stop();
    setSessionActive(false);
    setVoiceState("idle");
    setTranscript("");
    setResponse("");
  };

  const stateConfig = {
    idle: { label: sessionActive ? "Tap to speak" : "Start voice session", color: "text-muted-foreground" },
    listening: { label: "Listening...", color: "text-red-400" },
    processing: { label: "Thinking...", color: "text-yellow-400" },
    speaking: { label: "Speaking...", color: "text-primary" },
  };

  const cfg = stateConfig[voiceState];

  return (
    <div className="flex flex-col h-screen md:h-full bg-background">
      {/* Header */}
      <div className="px-4 md:px-8 py-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Voice Tutor</h1>
          <p className="text-xs text-muted-foreground">Hands-free learning with your AI</p>
        </div>
        <div className="flex items-center gap-2">
          {model && <span className="text-xs text-muted-foreground hidden md:block">{model.name}</span>}
          <button onClick={() => setAutoListen(!autoListen)}
            className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${autoListen ? "bg-primary/15 border-primary/30 text-primary" : "border-white/10 text-muted-foreground"}`}>
            Auto-listen {autoListen ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {/* Main Voice Area */}
      <div className="flex-1 flex flex-col items-center justify-between px-4 py-6 pb-28 md:pb-8 overflow-hidden">
        {/* Orb */}
        <div className="flex flex-col items-center space-y-6 flex-shrink-0">
          <div className="relative">
            <AIOrb className="w-44 h-44 md:w-56 md:h-56" mode={profile?.activeMode || "student"}
              pulse={voiceState !== "idle"} speaking={voiceState === "speaking"} />
            <AnimatePresence>
              {voiceState === "listening" && (
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute -inset-4 rounded-full border-2 border-red-400/40 animate-ping" />
              )}
            </AnimatePresence>
          </div>
          <div className="text-center space-y-1">
            <motion.p key={voiceState} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className={`font-semibold ${cfg.color}`}>{cfg.label}</motion.p>
            {transcript && voiceState === "listening" && (
              <p className="text-sm text-muted-foreground max-w-xs truncate">"{transcript}"</p>
            )}
          </div>
        </div>

        {/* Conversation History */}
        {history.length > 0 && (
          <div ref={scrollRef} className="w-full max-w-lg flex-1 overflow-y-auto mt-6 space-y-3 min-h-0">
            {history.map((h, i) => (
              <div key={i} className={`flex ${h.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${h.role === "user" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card/60 border border-white/8 rounded-tl-sm"}`}>
                  <p className="line-clamp-4">{h.text}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-4 mt-6 flex-shrink-0">
          {!sessionActive ? (
            <Button size="lg" onClick={startSession}
              className="rounded-full px-10 h-14 text-base font-semibold shadow-[0_0_40px_rgba(139,92,246,0.4)]">
              <Mic className="w-5 h-5 mr-2" /> Start Session
            </Button>
          ) : (
            <>
              <Button size="icon" onClick={voiceState === "listening" ? stopListening : startListening}
                disabled={voiceState === "processing" || voiceState === "speaking"}
                className={`w-16 h-16 rounded-full ${voiceState === "listening" ? "bg-red-500 hover:bg-red-600 shadow-[0_0_30px_rgba(239,68,68,0.5)]" : "shadow-[0_0_30px_rgba(139,92,246,0.4)]"}`}>
                {voiceState === "processing" ? <Loader2 className="w-6 h-6 animate-spin" />
                  : voiceState === "listening" ? <MicOff className="w-6 h-6" />
                  : <Mic className="w-6 h-6" />}
              </Button>
              {voiceState === "speaking" && (
                <Button size="icon" variant="outline" className="w-12 h-12 rounded-full border-white/15"
                  onClick={() => { window.speechSynthesis.cancel(); setVoiceState("idle"); }}>
                  <Volume2 className="w-5 h-5" />
                </Button>
              )}
              <Button size="icon" variant="outline" className="w-12 h-12 rounded-full border-red-500/30 text-red-400 hover:bg-red-500/10"
                onClick={endSession}>
                <PhoneOff className="w-5 h-5" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
