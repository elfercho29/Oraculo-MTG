"use client";
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import ManaSymbols from "@/components/card/ManaSymbols";

interface ScryfallCard {
  id: string;
  name: string;
  mana_cost?: string;
  type_line: string;
  set_name: string;
  image_uris?: { normal?: string };
  card_faces?: Array<{ image_uris?: { normal?: string } }>;
  prices: { eur?: string; usd?: string };
}

export default function SingleCardSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [card, setCard] = useState<ScryfallCard | null>(null);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const router = useRouter();

  async function search() {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setCard(null);
    setAdded(false);
    try {
      const res = await fetch(
        `https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(query)}`
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.details ?? "Carta no encontrada");
        return;
      }
      setCard(await res.json());
    } catch {
      setError("Error de conexión con Scryfall");
    } finally {
      setLoading(false);
    }
  }

  async function addToCollection() {
    if (!card) return;
    const res = await fetch("/api/collection/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardList: card.name }),
    });
    const data = await res.json();
    if (data.imported > 0) {
      setAdded(true);
      router.refresh();
    }
  }

  const imgSrc = card?.image_uris?.normal ?? card?.card_faces?.[0]?.image_uris?.normal;

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="Nombre de la carta (ej: Sol Ring)"
          className="flex-1 px-3 py-2 rounded-lg text-sm focus:outline-none"
          style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
        />
        <button
          onClick={search}
          disabled={loading}
          className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
          style={{ backgroundColor: "var(--gold)", color: "#111" }}
        >
          {loading ? "…" : "Buscar"}
        </button>
      </div>

      {error && <p className="text-sm" style={{ color: "#fca5a5" }}>{error}</p>}

      {card && (
        <div
          className="flex gap-4 p-4 rounded-xl"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
        >
          {imgSrc && (
            <Image src={imgSrc} alt={card.name} width={120} height={167} className="rounded-lg shadow-md flex-shrink-0" />
          )}
          <div className="flex-1 space-y-2">
            <h3 className="font-bold" style={{ color: "var(--gold-light)" }}>{card.name}</h3>
            <ManaSymbols cost={card.mana_cost} />
            <p className="text-sm" style={{ color: "var(--muted)" }}>{card.type_line}</p>
            <p className="text-sm">{card.set_name}</p>
            <div className="flex gap-4 text-sm font-mono">
              {card.prices.eur && <span>{card.prices.eur} €</span>}
              {card.prices.usd && <span style={{ color: "var(--muted)" }}>${card.prices.usd}</span>}
            </div>
            <button
              onClick={addToCollection}
              disabled={added}
              className="px-4 py-1.5 rounded-lg text-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: added ? "#14532d" : "var(--gold)", color: added ? "#86efac" : "#111" }}
            >
              {added ? "✓ Añadida" : "+ Añadir a la colección"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
