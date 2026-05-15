import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGetProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, CameraOff, Scan, Volume2, Loader2, RefreshCw, Send, ImagePlus, X } from "lucide-react";
import ReactMarkdown from "react-markdown";

type AnalysisState = "idle" | "capturing" | "analyzing" | "done" | "error";

export default function CameraPage() {
  const { data: profile } = useGetProfile();
  const [hasCamera, setHasCamera] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [analysisState, setAnalysisState] = useState<AnalysisState>("idle");
  const [result, setResult] = useState("");
  const [streamedResult, setStreamedResult] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    navigator.mediaDevices?.enumerateDevices()
      .then(devices => setHasCamera(devices.some(d => d.kind === "videoinput")))
      .catch(() => setHasCamera(false));
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      setCapturedImage(null);
    } catch {
      alert("Camera access denied. Please allow camera permissions.");
    }
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setCapturedImage(dataUrl);
    stopCamera();
    setAnalysisState("idle");
    setResult("");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCapturedImage(ev.target?.result as string);
      setAnalysisState("idle");
      setResult("");
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!capturedImage) return;
    const q = question.trim() || "What is this? Explain it clearly and visually.";
    setAnalysisState("analyzing");
    setStreamedResult("");
    setResult("");

    const [, base64] = capturedImage.split(",");
    const mimeType = capturedImage.startsWith("data:image/png") ? "image/png" : "image/jpeg";

    try {
      const res = await fetch("/api/gemini/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          question: q,
          mode: profile?.activeMode || "student",
          userAge: profile?.age ?? null,
        })
      });

      if (!res.body) throw new Error("No body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const line of decoder.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.done) break;
            if (parsed.content) {
              full += parsed.content;
              setStreamedResult(prev => prev + parsed.content);
            }
          } catch {}
        }
      }

      setResult(full);
      setAnalysisState("done");

      if (full) {
        const plain = full.replace(/```[\s\S]*?```/g, "diagram").replace(/[#*_`]/g, "").slice(0, 500);
        const utterance = new SpeechSynthesisUtterance(plain);
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      setAnalysisState("error");
    }
  };

  const reset = () => {
    setCapturedImage(null);
    setAnalysisState("idle");
    setResult("");
    setStreamedResult("");
    setQuestion("");
  };

  const QUICK_QUESTIONS = [
    "What is this?", "How does this work?", "Explain this diagram",
    "What are the key parts?", "Solve this problem", "Simplify this for me",
  ];

  return (
    <div className="flex flex-col h-screen md:h-full bg-background">
      {/* Header */}
      <div className="px-4 md:px-8 py-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2"><Scan className="w-5 h-5 text-primary" /> Camera Learning</h1>
          <p className="text-xs text-muted-foreground">Point camera at anything — I'll explain it</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-4 pb-28 md:pb-8 space-y-4">
        {/* Camera / Image area */}
        <div className="relative rounded-3xl overflow-hidden bg-card/30 border border-white/8 aspect-video max-w-2xl mx-auto">
          {!cameraActive && !capturedImage && (
            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Camera className="w-10 h-10 text-primary/50" />
              </div>
              <p className="text-muted-foreground text-sm">No image yet</p>
              <div className="flex gap-3">
                {hasCamera && (
                  <Button onClick={startCamera} className="rounded-xl">
                    <Camera className="w-4 h-4 mr-2" /> Open Camera
                  </Button>
                )}
                <Button variant="outline" className="rounded-xl border-white/10" onClick={() => fileInputRef.current?.click()}>
                  <ImagePlus className="w-4 h-4 mr-2" /> Upload Image
                </Button>
              </div>
            </div>
          )}

          {cameraActive && (
            <>
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
              <div className="absolute inset-0 border-2 border-primary/30 rounded-3xl pointer-events-none">
                <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-primary rounded-tl-lg" />
                <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-primary rounded-tr-lg" />
                <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-primary rounded-bl-lg" />
                <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-primary rounded-br-lg" />
              </div>
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                <Button onClick={capturePhoto} size="lg" className="rounded-full w-16 h-16 shadow-xl">
                  <div className="w-8 h-8 rounded-full bg-white" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full w-12 h-12 border-white/20 bg-black/30" onClick={stopCamera}>
                  <CameraOff className="w-5 h-5" />
                </Button>
              </div>
            </>
          )}

          {capturedImage && !cameraActive && (
            <>
              <img src={capturedImage} alt="Captured" className="w-full h-full object-contain bg-black/20" />
              <button onClick={reset} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />

        {/* Question input */}
        {capturedImage && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto space-y-3">
            <div className="flex flex-wrap gap-2">
              {QUICK_QUESTIONS.map(q => (
                <button key={q} onClick={() => setQuestion(q)}
                  className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${question === q ? "bg-primary/20 border-primary/40 text-primary" : "border-white/10 text-muted-foreground hover:border-white/25"}`}>
                  {q}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input value={question} onChange={e => setQuestion(e.target.value)}
                placeholder="Ask anything about this image..."
                className="bg-card/40 border-white/10 rounded-xl h-11"
                onKeyDown={e => e.key === "Enter" && analyzeImage()} />
              <Button onClick={analyzeImage} disabled={analysisState === "analyzing"} className="rounded-xl px-6 h-11 shrink-0">
                {analysisState === "analyzing" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Result */}
        <AnimatePresence>
          {(analysisState === "analyzing" || analysisState === "done") && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto bg-card/40 backdrop-blur-xl border border-white/8 rounded-3xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${analysisState === "analyzing" ? "bg-yellow-400 animate-pulse" : "bg-green-400"}`} />
                  <span className="text-sm font-medium">{analysisState === "analyzing" ? "Analyzing..." : "Analysis complete"}</span>
                </div>
                {analysisState === "done" && (
                  <div className="flex gap-2">
                    <button onClick={() => { const t = result.replace(/[#*_`]/g, ""); const u = new SpeechSynthesisUtterance(t.slice(0, 500)); window.speechSynthesis.speak(u); }}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      <Volume2 className="w-3.5 h-3.5" /> Read
                    </button>
                    <button onClick={reset} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      <RefreshCw className="w-3.5 h-3.5" /> New
                    </button>
                  </div>
                )}
              </div>
              <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5">
                <ReactMarkdown>{streamedResult || result}</ReactMarkdown>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {analysisState === "error" && (
          <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
            Analysis failed. Please try again.
          </div>
        )}
      </div>
    </div>
  );
}
