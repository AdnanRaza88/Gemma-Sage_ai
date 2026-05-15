import { useListGeminiConversations, useDeleteGeminiConversation } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { MessageSquare, Trash2, ChevronRight, History as HistoryIcon, Baby, Code, GraduationCap, Gamepad2, BookOpen } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

const MODE_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  child:   { icon: Baby,           color: "text-pink-400",    bg: "bg-pink-400/10" },
  teen:    { icon: Gamepad2,       color: "text-cyan-400",    bg: "bg-cyan-400/10" },
  student: { icon: GraduationCap,  color: "text-violet-400",  bg: "bg-violet-400/10" },
  pro:     { icon: Code,           color: "text-emerald-400", bg: "bg-emerald-400/10" },
  learn:   { icon: BookOpen,       color: "text-blue-400",    bg: "bg-blue-400/10" },
  build:   { icon: Code,           color: "text-purple-400",  bg: "bg-purple-400/10" },
  kids:    { icon: Baby,           color: "text-green-400",   bg: "bg-green-400/10" },
};

export default function History() {
  const { data: conversations = [], isLoading } = useListGeminiConversations();
  const deleteConversation = useDeleteGeminiConversation();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this conversation?")) return;
    setDeletingId(id);
    await deleteConversation.mutateAsync({ id });
    setDeletingId(null);
  };

  if (isLoading) {
    return <div className="h-full flex items-center justify-center"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 pb-28 md:pb-8 space-y-5">
      <div className="flex items-center gap-3">
        <HistoryIcon className="w-6 h-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Conversation History</h1>
          <p className="text-muted-foreground text-sm">{conversations.length} conversation{conversations.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
          <MessageSquare className="w-16 h-16 text-primary/15" />
          <div>
            <p className="font-medium text-muted-foreground">No conversations yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">Start a new session to begin learning</p>
          </div>
          <Link href="/sessions">
            <Button className="rounded-xl mt-2">Start Learning</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {conversations.map((conv, i) => {
              const cfg = MODE_CONFIG[conv.mode] || MODE_CONFIG.student;
              const ModeIcon = cfg.icon;
              return (
                <motion.div key={conv.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="bg-card/35 backdrop-blur-sm border-white/6 hover:bg-card/50 hover:border-white/12 transition-all group">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0`}>
                          <ModeIcon className={`w-5 h-5 ${cfg.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{conv.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={`text-xs capitalize ${cfg.color}`}>{conv.mode}</span>
                            <span className="text-xs text-muted-foreground">·</span>
                            <span className="text-xs text-muted-foreground">{format(new Date(conv.createdAt), "MMM d, yyyy · h:mm a")}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <Button variant="ghost" size="icon" className="w-8 h-8 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-400/10"
                            onClick={() => handleDelete(conv.id)} disabled={deletingId === conv.id}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                          <Link href={`/chat/${conv.id}`}>
                            <Button variant="ghost" size="icon" className="w-8 h-8 rounded-xl">
                              <ChevronRight className="w-4 h-4" />
                            </Button>
                          </Link>
                        </div>
                        {/* Mobile-visible resume link */}
                        <Link href={`/chat/${conv.id}`} className="md:hidden">
                          <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
