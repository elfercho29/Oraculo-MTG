"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormatBadge, { FORMAT_OPTIONS } from "./FormatBadge";

interface Deck {
  id: string;
  name: string;
  format: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { cards: number };
}

export default function DeckList({ decks }: { decks: Deck[] }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [format, setFormat] = useState("commander");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function createDeck() {
    if (!name.trim()) return;
    setLoading(true);
    await fetch("/api/decks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, format, description }),
    });
    setName(""); setDescription(""); setShowForm(false); setLoading(false);
    router.refresh();
  }

  async function deleteDeck(id: string, deckName: string) {
    if (!confirm(`¿Eliminar el mazo "${deckName}"?`)) return;
    await fetch(`/api/decks/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Create button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm((v) => !v)}
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ backgroundColor: "var(--gold)", color: "#111" }}
        >
          {showForm ? "Cancelar" : "+ Nuevo mazo"}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="p-5 rounded-xl space-y-3" style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}>
          <h3 className="font-semibold" style={{ color: "var(--gold-light)" }}>Nuevo mazo</h3>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del mazo"
            className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
          />
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
          >
            {FORMAT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción (opcional)"
            rows={2}
            className="w-full px-3 py-2 rounded-lg text-sm resize-none focus:outline-none"
            style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
          />
          <button
            onClick={createDeck}
            disabled={loading || !name.trim()}
            className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
            style={{ backgroundColor: "var(--gold)", color: "#111" }}
          >
            {loading ? "Creando…" : "Crear mazo"}
          </button>
        </div>
      )}

      {/* Deck grid */}
      {decks.length === 0 ? (
        <div className="text-center py-16" style={{ color: "var(--muted)" }}>
          <p className="text-4xl mb-3">🎴</p>
          <p>No tienes mazos todavía. ¡Crea el primero!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => (
            <div
              key={deck.id}
              className="rounded-xl p-5 flex flex-col gap-3 group relative"
              style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold truncate" style={{ color: "var(--gold-light)" }}>{deck.name}</h3>
                  <div className="mt-1">
                    <FormatBadge format={deck.format} />
                  </div>
                </div>
                <button
                  onClick={() => deleteDeck(deck.id, deck.name)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-xs px-1.5 py-0.5 rounded flex-shrink-0"
                  style={{ backgroundColor: "#7f1d1d", color: "#fca5a5" }}
                >
                  ✕
                </button>
              </div>

              {deck.description && (
                <p className="text-xs line-clamp-2" style={{ color: "var(--muted)" }}>{deck.description}</p>
              )}

              <div className="flex items-center justify-between mt-auto">
                <span className="text-sm" style={{ color: "var(--muted)" }}>
                  {deck._count.cards} carta{deck._count.cards !== 1 ? "s" : ""}
                </span>
                <Link
                  href={`/decks/${deck.id}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80"
                  style={{ backgroundColor: "rgba(201,168,76,0.2)", color: "var(--gold)" }}
                >
                  Abrir constructor →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
