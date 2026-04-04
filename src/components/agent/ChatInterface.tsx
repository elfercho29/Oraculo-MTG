"use client";
import { useState, useRef, useEffect } from "react";
import ChatMessage from "./ChatMessage";

interface Message {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

interface ContentBlock {
  type: string;
  text?: string;
  id?: string;
  name?: string;
  input?: unknown;
}

interface StreamEvent {
  type: "text" | "tool_call" | "tool_result" | "tool_error" | "done" | "error";
  content?: string;
  name?: string;
  input?: unknown;
  result?: unknown;
  error?: string;
  message?: string;
}

interface ToolActivity {
  name: string;
  input: unknown;
  result?: unknown;
  error?: string;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [toolActivity, setToolActivity] = useState<ToolActivity[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, toolActivity]);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    setToolActivity([]);

    // Build the messages for the API (convert our format to Anthropic format)
    const apiMessages = updatedMessages.map((m) => ({
      role: m.role,
      content: typeof m.content === "string" ? m.content : m.content,
    }));

    let assistantText = "";
    const pendingTools: Map<string, ToolActivity> = new Map();

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!res.body) throw new Error("No stream");

      const reader = res.body.getReader();
      const dec = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = dec.decode(value);
        const lines = chunk.split("\n").filter(Boolean);

        for (const line of lines) {
          try {
            const event: StreamEvent = JSON.parse(line);
            if (event.type === "text") {
              assistantText = event.content ?? "";
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return [...prev.slice(0, -1), { role: "assistant", content: assistantText }];
                }
                return [...prev, { role: "assistant", content: assistantText }];
              });
            } else if (event.type === "tool_call") {
              const ta: ToolActivity = { name: event.name ?? "", input: event.input };
              pendingTools.set(event.name ?? "", ta);
              setToolActivity(Array.from(pendingTools.values()));
            } else if (event.type === "tool_result") {
              const ta = pendingTools.get(event.name ?? "");
              if (ta) {
                ta.result = event.result;
                setToolActivity(Array.from(pendingTools.values()));
              }
            } else if (event.type === "tool_error") {
              const ta = pendingTools.get(event.name ?? "");
              if (ta) {
                ta.error = event.error;
                setToolActivity(Array.from(pendingTools.values()));
              }
            } else if (event.type === "error") {
              const errorMsg = event.message ?? "Error desconocido del servidor";
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return [...prev.slice(0, -1), { role: "assistant", content: `⚠️ ${errorMsg}` }];
                }
                return [...prev, { role: "assistant", content: `⚠️ ${errorMsg}` }];
              });
            }
          } catch { /* ignore parse errors */ }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error de conexión";
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  const SUGGESTIONS = [
    "¿Qué mazos Commander puedo armar con mis cartas?",
    "Muéstrame las cartas más valiosas de mi colección",
    "Construye un mazo Commander azul-negro",
    "¿Qué cartas de ramp tengo para Commander?",
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-6 py-12">
            <div className="text-4xl">🔮</div>
            <div className="text-center">
              <h2 className="text-xl font-bold" style={{ color: "var(--gold)" }}>Oráculo MTG</h2>
              <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
                Tu asesor experto en Magic: The Gathering
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => { setInput(s); textareaRef.current?.focus(); }}
                  className="text-left text-sm px-3 py-2 rounded-lg transition-colors hover:bg-white/10"
                  style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--foreground)" }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatMessage key={i} role={msg.role} content={typeof msg.content === "string" ? msg.content : ""} />
        ))}

        {/* Tool activity */}
        {loading && toolActivity.length > 0 && (
          <div className="space-y-1">
            {toolActivity.map((ta, i) => (
              <div
                key={i}
                className="text-xs px-3 py-1.5 rounded-lg"
                style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--muted)" }}
              >
                🔧 <span style={{ color: "var(--gold)" }}>{ta.name}</span>
                {ta.result != null && <span> → {JSON.stringify(ta.result).slice(0, 60)}…</span>}
                {ta.error && <span style={{ color: "#fca5a5" }}> ✗ {ta.error}</span>}
              </div>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex gap-1 px-4 py-2">
            <span className="animate-bounce" style={{ color: "var(--gold)", animationDelay: "0ms" }}>●</span>
            <span className="animate-bounce" style={{ color: "var(--gold)", animationDelay: "150ms" }}>●</span>
            <span className="animate-bounce" style={{ color: "var(--gold)", animationDelay: "300ms" }}>●</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t" style={{ borderColor: "var(--border)" }}>
        <div
          className="flex gap-2 rounded-xl p-2"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Pregunta al Oráculo… (Enter para enviar)"
            rows={2}
            className="flex-1 bg-transparent text-sm resize-none focus:outline-none p-1"
            style={{ color: "var(--foreground)" }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="self-end px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 transition-opacity"
            style={{ backgroundColor: "var(--gold)", color: "#111" }}
          >
            Enviar
          </button>
        </div>
        <p className="text-xs mt-1 text-center" style={{ color: "var(--muted)" }}>
          Shift+Enter para nueva línea
        </p>
      </div>
    </div>
  );
}
