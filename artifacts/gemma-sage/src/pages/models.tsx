import { useListModels, useGetActiveModel, useSetActiveModel } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Cpu, CheckCircle2, Download, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function Models() {
  const { data: models = [] } = useListModels();
  const { data: activeModel } = useGetActiveModel();
  const setActiveModel = useSetActiveModel();

  const handleSetModel = (modelId: string) => {
    setActiveModel.mutate({ data: { modelId } });
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 pt-12">
      <div className="mb-12">
        <h1 className="text-4xl font-serif font-bold mb-4">Neural Architecture</h1>
        <p className="text-muted-foreground text-lg">Manage and switch between different Gemma intelligence models.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {models.map(model => (
          <Card key={model.id} className={`bg-card/40 backdrop-blur-xl transition-all ${activeModel?.id === model.id ? 'border-primary shadow-[0_0_30px_rgba(139,92,246,0.2)]' : 'border-white/10 hover:border-white/20'}`}>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cpu className={`w-5 h-5 ${activeModel?.id === model.id ? 'text-primary' : 'text-muted-foreground'}`} />
                    <h3 className="text-xl font-bold">{model.name}</h3>
                  </div>
                  <Badge variant="secondary" className="bg-primary/20 text-primary hover:bg-primary/30 border-none">
                    {model.paramCount} Params
                  </Badge>
                </div>
                {activeModel?.id === model.id && (
                  <Badge className="bg-primary text-primary-foreground gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </Badge>
                )}
              </div>
              
              <p className="text-sm text-muted-foreground h-10 line-clamp-2">{model.description}</p>
              
              <div className="flex items-center gap-4 text-xs text-muted-foreground bg-background/50 p-3 rounded-lg">
                <div className="flex items-center gap-1">
                  <Download className="w-3 h-3" /> {model.sizeGb}GB
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-yellow-500" /> Best for {model.recommendedFor}
                </div>
              </div>

              {!model.isDownloaded && model.downloadProgress != null && model.downloadProgress > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Downloading...</span>
                    <span>{model.downloadProgress}%</span>
                  </div>
                  <Progress value={model.downloadProgress} className="h-2 bg-white/5" />
                </div>
              )}

              <Button 
                variant={activeModel?.id === model.id ? "outline" : "default"}
                className="w-full"
                disabled={activeModel?.id === model.id || (!model.isDownloaded && model.downloadProgress === null)}
                onClick={() => handleSetModel(model.id)}
              >
                {activeModel?.id === model.id ? 'Currently Active' : 
                 (!model.isDownloaded ? 'Download Model' : 'Switch to Model')}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}