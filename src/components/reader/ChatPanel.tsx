import { useState, useRef, useEffect, type FormEvent } from "react";
import { Send, Sparkles } from "lucide-react";
import { apiStream } from "@/lib/api";
import type { Piece } from "@/lib/pieces";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function InkMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m12 19 7-7 3 3-7 7-3-3z" />
      <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
      <path d="m2 2 7.586 7.586" />
      <circle cx="11" cy="11" r="2" />
    </svg>
  );
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function ChatPanel({ piece }: { piece: Piece }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `I am here to read “${piece.title || "this piece"}” with you. What stirs in you as you read it?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await apiStream("/public/chat", {
        pieceId: piece.id,
        messages: nextMessages,
      });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let assistantReply = "";

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantReply += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content: assistantReply };
          return updated;
        });
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Something went wrong while connecting with the reader.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col justify-between overflow-hidden pt-4">
      <div className="flex-1 space-y-4 overflow-y-auto px-1 pr-2 text-sm">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col gap-1 rounded-xl p-3 ${
              m.role === "assistant"
                ? "border border-border/60 bg-muted/30 font-serif italic text-foreground"
                : "ml-auto max-w-[85%] bg-primary text-primary-foreground"
            }`}
          >
            <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
          </div>
        ))}
        {loading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
            <Sparkles className="h-3.5 w-3.5" /> reading and reflecting…
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-2 border-t border-border pt-3">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about “${piece.title || "this piece"}”…`}
          className="min-h-[80px] resize-none text-xs"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit(e);
            }
          }}
        />
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">Press Enter to send, Shift+Enter for new line</span>
          <Button type="submit" size="sm" disabled={loading || !input.trim()} className="h-8 gap-1.5 px-3">
            <Send className="h-3.5 w-3.5" /> send
          </Button>
        </div>
      </form>
    </div>
  );
}
