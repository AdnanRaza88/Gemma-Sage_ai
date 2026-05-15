import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  useGetGeminiConversation,
  getGetGeminiConversationQueryKey,
  useListGeminiMessages,
  getListGeminiMessagesQueryKey,
  useGetProfile,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Mic, MicOff, Send, Volume2, VolumeX, Bot, User, Loader2, Copy, Check, ChevronDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import mermaid from "mermaid";

mermaid.initialize({ startOnLoad: false, theme: "dark", darkMode: true, securityLevel: "loose" });

function MermaidDiagram({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useRef(`mermaid-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    if (!ref.current) return;
    mermaid.render(id.current, chart).then((result: { svg: string }) => {
      if (ref.current) ref.current.innerHTML = result.svg;
    }).catch(() => {
      if (ref.current) ref.current.textContent = chart;
    });
  }, [chart]);

  return <div ref={ref} className="flex justify-center py-4 overflow-x-auto" />;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="rounded-xl overflow-hidden border border-white/8 my-3">
      <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/8">
        <span className="text-xs text-muted-foreground font-mono">{language || "code"}</span>
        <button onClick={copy} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
          {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto bg-black/30 text-sm">
        <code className="font-mono text-green-300/90">{code}</code>
      </pre>
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  const mermaidRegex = /```mermaid\n([\s\S]*?)```/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = mermaidRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <ReactMarkdown key={key++} className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-headings:my-2"
          components={{
            code({ className, children, ...props }) {
              const lang = (className || "").replace("language-", "");
              const isBlock = !props.node?.position || content.includes("```");
              if (isBlock && lang) return <CodeBlock language={lang} code={String(children).trim()} />;
              return <code className="bg-white/10 rounded px-1.5 py-0.5 text-xs font-mono text-violet-300" {...props}>{children}</code>;
            }
          }}>
          {content.slice(lastIndex, match.index)}
        </ReactMarkdown>
      );
    }
    parts.push(<MermaidDiagram key={key++} chart={match[1]} />);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push(
      <ReactMarkdown key={key++} className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-headings:my-2"
        components={{
          code({ className, children, ...props }) {
            const lang = (className || "").replace("language-", "");
            if (lang) return <CodeBlock language={lang} code={String(children).trim()} />;
            return <code className="bg-white/10 rounded px-1.5 py-0.5 text-xs font-mono text-violet-300" {...props}>{children}</code>;
          }
        }}>
        {content.slice(lastIndex)}
      </ReactMarkdown>
    );
  }

  return <>{parts}</>;
}

const MODE_LABELS: Record<string, string> = {
  child: "Child 🌟", teen: "Teen ⚡", student: "Student 📚", pro: "Pro 🚀",
  learn: "Learn", build: "Build", kids: "Kids",
};

export default function Chat() {
  const params = useParams();
  const id = parseInt(params.conversationId || "0", 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: profile } = useGetProfile();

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
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamedText, scrollToBottom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = () => setShowScrollBtn(el.scrollTop < el.scrollHeight - el.clientHeight - 100);
    el.addEventListener("scroll", handler);
    return () => el.removeEventListener("scroll", handler);
  }, []);

  const startListening = () => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results as any[]).map((r: any) => r[0].transcript).join("");
      setInput(transcript);
    };
    recognition.onerror = recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (!voiceEnabled || !text) return;
    const plain = text.replace(/```[\s\S]*?```/g, "diagram").replace(/[#*_`]/g, "").trim();
    const utterance = new SpeechSynthesisUtterance(plain.slice(0, 500));
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = async () => {
    if (!input.trim() || isStreaming || !conversation) return;
    const userText = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamedText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    try {
      const response = await fetch(`/api/gemini/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: userText,
          mode: conversation.mode,
          userAge: profile?.age ?? null,
          schoolLevel: profile?.schoolLevel ?? null,
        })
      });

      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = decoder.decode(value).split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (!data) continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.done) break;
            if (parsed.content) {
              fullResponse += parsed.content;
              setStreamedText(prev => prev + parsed.content);
            }
          } catch {}
        }
      }

      speakText(fullResponse);
      queryClient.invalidateQueries({ queryKey: getListGeminiMessagesQueryKey(id) });
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsStreaming(false);
      setStreamedText("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  if (!id) { setLocation("/sessions"); return null; }
  if (isLoadingConv || isLoadingMsgs) {
    return <div className="h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="flex flex-col h-screen md:h-full bg-background">
      {/* Header */}
      <header className="flex-none px-4 md:px-6 py-3 border-b border-white/5 bg-background/70 backdrop-blur-xl flex items-center justify-between">
        <div className="min-w-0">
          <h2 className="font-bold text-base truncate">{conversation?.title || "Chat"}</h2>
          <p className="text-xs text-muted-foreground">{MODE_LABELS[conversation?.mode || ""] || conversation?.mode} Mode</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="ghost" size="icon" className={`h-9 w-9 rounded-xl ${voiceEnabled ? "text-primary bg-primary/10" : "text-muted-foreground"}`}
            onClick={() => setVoiceEnabled(!voiceEnabled)}>
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 md:px-6 py-4 relative">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <Bot className="w-16 h-16 text-primary/30" />
              <div>
                <p className="font-medium text-muted-foreground">Ask me anything</p>
                <p className="text-sm text-muted-foreground/60 mt-1">I'll give you direct answers, then offer to explain further if you'd like.</p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <Avatar className={`w-8 h-8 border shrink-0 mt-0.5 ${msg.role === "user" ? "border-primary/30" : "border-white/10"}`}>
                  {msg.role === "user"
                    ? <AvatarFallback className="bg-primary/15 text-primary text-xs">{profile?.name?.charAt(0) || <User className="w-4 h-4" />}</AvatarFallback>
                    : <AvatarFallback className="bg-card text-xs"><Bot className="w-4 h-4 text-primary" /></AvatarFallback>}
                </Avatar>
                <div className={`max-w-[85%] md:max-w-[78%] rounded-2xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-tr-sm shadow-[0_4px_20px_rgba(139,92,246,0.25)]"
                    : "bg-card/60 backdrop-blur-md border border-white/6 rounded-tl-sm"
                }`}>
                  {msg.role === "user"
                    ? <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    : <MessageContent content={msg.content} />}

                  {msg.role === "assistant" && (
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/5">
                      <button onClick={() => speakText(msg.content)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                        <Volume2 className="w-3 h-3" /> Read aloud
                      </button>
                      <button onClick={() => navigator.clipboard.writeText(msg.content)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {isStreaming && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
                <Avatar className="w-8 h-8 border border-white/10 shrink-0 mt-0.5">
                  <AvatarFallback className="bg-card"><Bot className="w-4 h-4 text-primary" /></AvatarFallback>
                </Avatar>
                <div className="max-w-[85%] md:max-w-[78%] rounded-2xl px-4 py-3 bg-card/60 backdrop-blur-md border border-white/6 rounded-tl-sm">
                  {streamedText ? <MessageContent content={streamedText} /> : (
                    <div className="flex items-center gap-1 py-1">
                      {[0, 0.15, 0.3].map((d, i) => (
                        <span key={i} className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: `${d}s` }} />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {showScrollBtn && (
          <button onClick={scrollToBottom}
            className="fixed bottom-28 md:bottom-24 right-6 w-9 h-9 rounded-full bg-primary/80 text-white flex items-center justify-center shadow-lg hover:bg-primary transition-colors z-10">
            <ChevronDown className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Input Area */}
      <div className="flex-none px-3 md:px-6 py-3 bg-background/70 backdrop-blur-xl border-t border-white/5 pb-safe">
        <div className="max-w-3xl mx-auto flex items-end gap-2">
          <Button variant={isListening ? "default" : "ghost"} size="icon"
            className={`w-10 h-10 rounded-xl shrink-0 mb-0.5 ${isListening ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" : ""}`}
            onClick={startListening}>
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
          <div className="flex-1 relative bg-card/50 border border-white/10 rounded-2xl focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
            <Textarea ref={textareaRef} value={input} onChange={handleTextareaChange} onKeyDown={handleKeyDown}
              placeholder={isListening ? "Listening..." : "Ask anything..."}
              className="w-full bg-transparent border-0 focus-visible:ring-0 resize-none py-3 px-4 pr-12 text-sm min-h-[44px] max-h-40 rounded-2xl"
              rows={1} />
            <Button size="icon" onClick={handleSend} disabled={!input.trim() || isStreaming}
              className="absolute right-2 bottom-2 w-8 h-8 rounded-xl">
              {isStreaming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
