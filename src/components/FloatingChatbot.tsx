import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Loader2, Trash2, Minus } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

const GROQ_URL = "/api/groq/openai/v1/chat/completions";

const SYSTEM_PROMPT = `You are an expert AI tutor and doubt-solving assistant. You help students with:
- Academic questions (Math, Science, History, etc.)
- Programming doubts (Java, Python, JavaScript, etc.)
- Aptitude and reasoning problems
- Explaining quiz answers and concepts
- Step-by-step solutions with examples

Keep answers clear, concise, and educational. Use bullet points and code blocks where helpful.`;

async function askGroq(messages: Message[]): Promise<string> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any)?.error?.message ?? `API error ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "Sorry, I couldn't generate a response.";
}

export function FloatingChatbot() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && !minimized) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [messages, open, minimized]);

  useEffect(() => {
    if (open && !minimized) inputRef.current?.focus();
  }, [open, minimized]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const newMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    try {
      const reply = await askGroq(newMessages);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ ${err instanceof Error ? err.message : "Something went wrong."}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          title="Ask AI"
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full gradient-primary text-white shadow-2xl hover:scale-110 active:scale-95 transition-transform"
        >
          <MessageCircle className="h-6 w-6" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-400 text-[9px] font-bold text-white">
            AI
          </span>
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex flex-col rounded-3xl shadow-2xl transition-all duration-300 ${
            minimized ? "h-14 w-72" : "h-[520px] w-[360px] sm:w-[400px]"
          }`}
          style={{
            background: "rgba(255,255,255,0.75)",
            backdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.5)",
          }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 rounded-t-3xl gradient-primary text-white shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
              <MessageCircle className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">AI Doubt Solver</p>
              {!minimized && (
                <p className="text-[10px] opacity-80 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-300 inline-block" />
                  Online · Powered by Groq
                </p>
              )}
            </div>
            <button
              onClick={() => setMinimized((v) => !v)}
              className="rounded-lg p-1.5 hover:bg-white/20 transition"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                setOpen(false);
                setMinimized(false);
              }}
              className="rounded-lg p-1.5 hover:bg-white/20 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!minimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center text-sm text-muted-foreground py-8 space-y-2">
                    <p className="text-2xl">🤖</p>
                    <p className="font-medium">Hi! I'm your AI tutor.</p>
                    <p className="text-xs">
                      Ask me anything — Java, aptitude, GK, concepts, quiz explanations…
                    </p>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                        m.role === "user"
                          ? "gradient-primary text-white rounded-br-sm"
                          : "bg-white/60 text-foreground rounded-bl-sm border border-white/50"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white/60 border border-white/50 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="text-xs text-muted-foreground">Thinking…</span>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Clear button */}
              {messages.length > 0 && (
                <div className="px-4 pb-1 flex justify-end">
                  <button
                    onClick={() => setMessages([])}
                    className="text-xs text-muted-foreground hover:text-red-500 flex items-center gap-1 transition"
                  >
                    <Trash2 className="h-3 w-3" /> Clear chat
                  </button>
                </div>
              )}

              {/* Input */}
              <div className="px-3 pb-3 shrink-0">
                <div className="flex items-center gap-2 rounded-2xl bg-white/60 border border-white/50 px-3 py-2">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKey}
                    placeholder="Ask a question…"
                    disabled={loading}
                    className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground"
                  />
                  <button
                    onClick={send}
                    disabled={!input.trim() || loading}
                    className="flex h-8 w-8 items-center justify-center rounded-xl gradient-primary text-white disabled:opacity-40 transition hover:scale-105"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
