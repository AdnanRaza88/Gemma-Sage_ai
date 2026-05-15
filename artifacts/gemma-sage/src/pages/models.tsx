import { useState } from "react";
import { useListModels, useGetActiveModel, useSetActiveModel } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Cpu, CheckCircle2, Download, Zap, MemoryStick, ExternalLink, Gauge, Star, Info } from "lucide-react";
import { motion } from "framer-motion";

const SPEED_COLORS: Record<string, string> = {
  "Very Fast": "text-green-400 bg-green-400/10 border-green-400/20",
  "Fast": "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  "Medium": "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
  "Slow": "text-orange-400 bg-orange-400/10 border-orange-400/20",
};

const QUALITY_STARS: Record<string, number> = {
  "Good": 2, "Very Good": 3, "Excellent": 4, "State of the Art": 5,
};

const QUANT_DESCRIPTIONS: Record<string, string> = {
  "Q4_K_M": "4-bit K-quantization medium — best balance of speed and quality",
  "Q4_0": "4-bit base quantization — fastest, slightly lower quality",
  "Q8_0": "8-bit quantization — near original quality, higher RAM usage",
};

export default function Models() {
  const { data: models = [] } = useListModels();
  const { data: activeModel } = useGetActiveModel();
  const setActiveModel = useSetActiveModel();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});

  const handleSetModel = (modelId: string) => {
    setActiveModel.mutate({ data: { modelId } });
  };

  const simulateDownload = (modelId: string) => {
    setDownloadingId(modelId);
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 8 + 2;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setDownloadingId(null);
        setDownloadProgress(prev => ({ ...prev, [modelId]: 100 }));
      } else {
        setDownloadProgress(prev => ({ ...prev, [modelId]: progress }));
      }
    }, 400);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 pb-28 md:pb-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Neural Models</h1>
        <p className="text-muted-foreground mt-1 text-sm">Real Gemma models — download for true offline AI inference</p>
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-blue-500/8 border border-blue-500/15">
        <Info className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-blue-300">Offline inference:</span> Download GGUF models from HuggingFace for true local AI.
          Currently using <span className="text-primary font-medium">Gemini API</span> for cloud inference. Offline support via llama.cpp is architecture-ready.
        </p>
      </div>

      <div className="grid gap-4">
        {models.map((model, idx) => {
          const isActive = activeModel?.id === model.id;
          const downloading = downloadingId === model.id;
          const progress = downloadProgress[model.id] ?? model.downloadProgress ?? 0;
          const isDownloaded = model.isDownloaded || progress >= 100;
          const qualityStars = QUALITY_STARS[model.quality] ?? 3;
          const expanded = expandedId === model.id;

          return (
            <motion.div key={model.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
              <Card className={`transition-all duration-200 ${isActive ? "border-primary/40 bg-primary/5 shadow-[0_0_30px_rgba(139,92,246,0.12)]" : "border-white/8 bg-card/40 hover:border-white/15"} backdrop-blur-md`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isActive ? "bg-primary/20" : "bg-white/5"}`}>
                      <Cpu className={`w-6 h-6 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base">{model.name}</h3>
                            {isActive && (
                              <Badge className="bg-primary text-primary-foreground gap-1 text-xs h-5">
                                <CheckCircle2 className="w-3 h-3" /> Active
                              </Badge>
                            )}
                            {isDownloaded && !isActive && (
                              <Badge variant="outline" className="text-green-400 border-green-400/30 bg-green-400/8 text-xs h-5 gap-1">
                                <span className="w-1.5 h-1.5 bg-green-400 rounded-full" /> Offline
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 flex-wrap">
                            <span className={`text-xs px-2 py-0.5 rounded-lg border ${SPEED_COLORS[model.speed] || "text-muted-foreground"}`}>
                              <Zap className="w-3 h-3 inline mr-1" />{model.speed}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono bg-white/5 border border-white/8 px-2 py-0.5 rounded-lg">{model.quantization}</span>
                            <span className="text-xs text-muted-foreground">{model.paramCount} params</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="flex items-center gap-1 justify-end">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < qualityStars ? "text-yellow-400 fill-yellow-400" : "text-white/10"}`} />
                            ))}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{model.quality}</p>
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{model.description}</p>

                      {/* Stats Row */}
                      <div className="flex items-center gap-4 mt-3 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Download className="w-3 h-3" />
                          <span>{model.sizeGb} GB download</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MemoryStick className="w-3 h-3" />
                          <span>{model.ramRequiredGb} GB RAM needed</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Gauge className="w-3 h-3" />
                          <span>{model.recommendedFor}</span>
                        </div>
                      </div>

                      {/* Download Progress */}
                      {(downloading || (progress > 0 && progress < 100)) && (
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-yellow-400">Downloading...</span>
                            <span className="text-muted-foreground">{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-1.5 bg-white/5" />
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 mt-4 flex-wrap">
                        {isActive ? (
                          <Button variant="outline" size="sm" disabled className="rounded-xl border-primary/30 text-primary text-xs h-8">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Currently Active
                          </Button>
                        ) : isDownloaded ? (
                          <Button size="sm" onClick={() => handleSetModel(model.id)}
                            disabled={setActiveModel.isPending}
                            className="rounded-xl text-xs h-8 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
                            Switch to This Model
                          </Button>
                        ) : downloading ? (
                          <Button size="sm" variant="outline" disabled className="rounded-xl border-white/10 text-xs h-8">
                            <Gauge className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Downloading...
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => simulateDownload(model.id)}
                            className="rounded-xl border-white/10 text-xs h-8 hover:border-primary/30">
                            <Download className="w-3.5 h-3.5 mr-1.5" /> Download ({model.sizeGb} GB)
                          </Button>
                        )}

                        {model.huggingFaceUrl && (
                          <a href={model.huggingFaceUrl} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 h-8 rounded-xl border border-transparent hover:border-white/10">
                            <ExternalLink className="w-3.5 h-3.5" /> HuggingFace
                          </a>
                        )}

                        <button onClick={() => setExpandedId(expanded ? null : model.id)}
                          className="text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto">
                          {expanded ? "Less info" : "More info"}
                        </button>
                      </div>

                      {expanded && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                          className="mt-3 pt-3 border-t border-white/5 text-xs text-muted-foreground space-y-1">
                          <p><span className="text-foreground/60 font-medium">Quantization:</span> {QUANT_DESCRIPTIONS[model.quantization] || model.quantization}</p>
                          <p><span className="text-foreground/60 font-medium">Best for:</span> {model.recommendedFor}</p>
                          <p><span className="text-foreground/60 font-medium">Model format:</span> GGUF (llama.cpp compatible)</p>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
