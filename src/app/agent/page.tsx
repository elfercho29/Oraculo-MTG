import ChatInterface from "@/components/agent/ChatInterface";

export const metadata = { title: "Oráculo IA | MTG" };

export default function AgentPage() {
  return (
    <div className="flex flex-col h-screen">
      <div className="px-6 py-4 border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
        <h1 className="text-xl font-bold" style={{ color: "var(--gold)" }}>🔮 Oráculo IA</h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Tu asesor experto — conoce toda tu colección
        </p>
      </div>
      <div className="flex-1 overflow-hidden">
        <ChatInterface />
      </div>
    </div>
  );
}
