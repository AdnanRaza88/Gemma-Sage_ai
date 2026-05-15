import { useState, useRef, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  useGetGeminiConversation, 
  getGetGeminiConversationQueryKey,
  useListGeminiMessages,
  getListGeminiMessagesQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Mic, MicOff, Send, Volume2, VolumeX, Bot, User, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import mermaid from "mermaid";

function MermaidDiagram({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    mermaid.initialize({ startOnLoad: true, theme: 'dark' });
    if (ref.current) {
      mermaid.render(`mermaid-${Math.random().toString(36).substr(2, 9)}`, chart).then((result: { svg: string }) => {
        if (ref.current) {
          ref.current.innerHTML = result.svg;
        }
      });
    }
  }, [chart]);

  return <div ref={ref} className="mermaid flex justify-center py-4" />;
}

export default function Chat() {
  const params = useParams();
  const id = parseInt(params.conversationId || "0", 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: conversation, isLoading: isLoadingConv } = useGetGeminiConversation(id, { 
    query: { enabled: !!id, queryKey: getGetGeminiConversationQueryKey(id) } 
  });
  
  const { data: messages = [], isLoading: isLoadingMsgs } = useListGeminiMessages(id, {
    query: { enabled: !!id, queryKey: getListGeminiMessagesQueryKey(id) }
  });

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages, streamedText]);

  const startListening = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => setIsListening(true);
      
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result) => result.transcript)
          .join('');
        setInput(transcript);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognition.start();
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isStreaming || !conversation) return;

    const userText = input;
    setInput("");
    setIsStreaming(true);
    setStreamedText("");

    // Optimistically add user message (though it will be fetched from API later)
    
    try {
      const response = await fetch(`/api/gemini/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userText, mode: conversation.mode })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (!data) continue;
            
            try {
              const parsed = JSON.parse(data);
              if (parsed.done) {
                break;
              }
              if (parsed.content) {
                fullResponse += parsed.content;
                setStreamedText(prev => prev + parsed.content);
              }
            } catch (e) {
              console.error("Failed to parse SSE data", e);
            }
          }
        }
      }

      if (voiceEnabled && fullResponse) {
        const utterance = new SpeechSynthesisUtterance(fullResponse);
        window.speechSynthesis.speak(utterance);
      }

      queryClient.invalidateQueries({ queryKey: getListGeminiMessagesQueryKey(id) });
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsStreaming(false);
      setStreamedText("");
    }
  };

  if (!id) return null;

  if (isLoadingConv || isLoadingMsgs) {
    return <div className="h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const renderMessageContent = (content: string) => {
    const mermaidRegex = /```mermaid\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = mermaidRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <ReactMarkdown key={`md-${lastIndex}`} className="prose prose-invert max-w-none">
            {content.slice(lastIndex, match.index)}
          </ReactMarkdown>
        );
      }
      parts.push(<MermaidDiagram key={`mermaid-${match.index}`} chart={match[1]} />);
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push(
        <ReactMarkdown key={`md-${lastIndex}`} className="prose prose-invert max-w-none">
          {content.slice(lastIndex)}
        </ReactMarkdown>
      );
    }

    return parts;
  };

  return (
    <div className="flex flex-col h-full bg-background relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background pointer-events-none" />
      
      {/* Header */}
      <header className="flex-none px-6 py-4 border-b border-white/5 bg-background/50 backdrop-blur-xl z-10 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-serif font-bold">{conversation?.title}</h2>
          <p className="text-sm text-muted-foreground capitalize">{conversation?.mode} Mode</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setVoiceEnabled(!voiceEnabled)} className={voiceEnabled ? "text-primary" : "text-muted-foreground"}>
            {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
        </div>
      </header>

      {/* Messages Area */}
      <ScrollArea ref={scrollRef} className="flex-1 px-4 py-6 z-10">
        <div className="max-w-4xl mx-auto space-y-6">
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <Avatar className={`w-10 h-10 border ${msg.role === 'user' ? 'border-primary/50' : 'border-white/10'}`}>
                  {msg.role === 'user' ? (
                    <AvatarFallback className="bg-primary/20"><User className="w-5 h-5 text-primary" /></AvatarFallback>
                  ) : (
                    <AvatarFallback className="bg-card"><Bot className="w-5 h-5" /></AvatarFallback>
                  )}
                </Avatar>
                <div className={`max-w-[80%] rounded-2xl p-5 ${
                  msg.role === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-tr-sm shadow-[0_4px_20px_rgba(139,92,246,0.3)]' 
                    : 'bg-card/50 backdrop-blur-md border border-white/5 rounded-tl-sm'
                }`}>
                  {msg.role === 'user' ? (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  ) : (
                    renderMessageContent(msg.content)
                  )}
                </div>
              </motion.div>
            ))}
            
            {/* Streaming Message */}
            {isStreaming && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-4 flex-row"
              >
                <Avatar className="w-10 h-10 border border-white/10">
                  <AvatarFallback className="bg-card"><Bot className="w-5 h-5" /></AvatarFallback>
                </Avatar>
                <div className="max-w-[80%] rounded-2xl p-5 bg-card/50 backdrop-blur-md border border-white/5 rounded-tl-sm">
                  {streamedText ? renderMessageContent(streamedText) : <span className="animate-pulse">...</span>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="flex-none p-4 z-10 bg-background/50 backdrop-blur-xl border-t border-white/5">
        <div className="max-w-4xl mx-auto flex gap-2">
          <Button 
            variant={isListening ? "default" : "outline"} 
            size="icon" 
            className="w-12 h-12 rounded-full shrink-0"
            onClick={startListening}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </Button>
          <div className="flex-1 relative">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Ask anything..."
              className="w-full h-12 pl-4 pr-12 rounded-full bg-card/50 border-white/10 focus-visible:ring-primary/50"
            />
            <Button 
              size="icon" 
              className="absolute right-1 top-1 w-10 h-10 rounded-full"
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}