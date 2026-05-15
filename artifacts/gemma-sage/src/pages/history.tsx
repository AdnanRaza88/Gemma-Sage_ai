import { useListGeminiConversations, useDeleteGeminiConversation } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { MessageSquare, Trash2, ArrowRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function History() {
  const { data: conversations = [] } = useListGeminiConversations();
  const deleteConv = useDeleteGeminiConversation();
  const queryClient = useQueryClient();

  const handleDelete = async (id: number) => {
    await deleteConv.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: ["/api/gemini/conversations"] });
  };

  const grouped = conversations.reduce((acc, conv) => {
    const date = format(new Date(conv.createdAt), "MMMM d, yyyy");
    if (!acc[date]) acc[date] = [];
    acc[date].push(conv);
    return acc;
  }, {} as Record<string, typeof conversations>);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pt-12">
      <div className="mb-12">
        <h1 className="text-4xl font-serif font-bold mb-4">Memory Core</h1>
        <p className="text-muted-foreground text-lg">Your past sessions and explorations.</p>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <Card className="bg-card/30 border-dashed border-white/10 text-center py-12">
          <CardContent>
            <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-bold mb-2">No history yet</h3>
            <p className="text-muted-foreground mb-6">Start your first learning session to build memory.</p>
            <Button asChild><Link href="/sessions">Start Learning</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([date, convs]) => (
            <div key={date} className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider pl-2">{date}</h3>
              <div className="grid gap-3">
                {convs.map(conv => (
                  <Card key={conv.id} className="bg-card/40 backdrop-blur-md border-white/5 hover:border-primary/50 transition-colors group">
                    <CardContent className="p-0 flex items-center">
                      <Link href={`/chat/${conv.id}`} className="flex-1 p-4 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <MessageSquare className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-lg truncate">{conv.title}</h4>
                          <p className="text-sm text-muted-foreground capitalize">{conv.mode} Mode</p>
                        </div>
                        <ArrowRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                      <div className="p-4 pl-0">
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive hover:bg-destructive/20" onClick={() => handleDelete(conv.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}