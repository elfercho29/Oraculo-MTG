"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import ManaSymbols from "@/components/card/ManaSymbols";
import DeckStats from "./DeckStats";
import FormatBadge, { FORMAT_OPTIONS } from "./FormatBadge";

interface Card {
  id: string;
  name: string;
  manaCost: string | null;
  cmc: number;
  colors: string;
  typeLine: string;
  imageUris: string | null;
  priceEur: string | null;
}

interface DeckCardEntry {
  id: string;
  cardId: string;
  quantity: number;
  zone: string;
  card: Card & { oracleText: string | null };
}

interface DeckData {
  id: string;
  name: string;
  format: string;
  description: string | null;
  commanderId: string | null;
  cards: DeckCardEntry[];
}

interface EdhrecRecommendation {
  name: string;
  synergy: number;
  inclusion: number;
  percentDecks: number;
  category: string;
  owned: boolean;
  cardId: string | null;
  quantity: number;
  priceEur: string | null;
}

const ZONE_LABELS: Record<string, string> = {
  commander: "Comandante",
  mainboard: "Mazo principal",
  sideboard: "Sideboard",
};

const RARITY_COLOR: Record<string, string> = {
  mythic: "#e76f22", rare: "#c5a441", uncommon: "#8fa9af", common: "#d0d0d0",
};

export default function DeckBuilder({
  deck: initialDeck,
  collection,
}: {
  deck: DeckData;
  collection: Card[];
}) {
  const [deck, setDeck] = useState(initialDeck);
  const [search, setSearch] = useState("");
  const [zone, setZone] = useState("mainboard");
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(deck.name);
  const [saving, setSaving] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<"collection" | "edhrec">("collection");
  const [edhrec, setEdhrec] = useState<EdhrecRecommendation[]>([]);
  const [edhrecLoading, setEdhrecLoading] = useState(false);
  const [edhrecError, setEdhrecError] = useState<string | null>(null);
  const [edhrecFilter, setEdhrecFilter] = useState("");
  const router = useRouter();

  const deckCardIds = new Set(deck.cards.map((dc) => dc.cardId));

  // Get commander name for EDHREC
  const commanderEntry = deck.cards.find((c) => c.zone === "commander");
  const commanderName = commanderEntry?.card.name ?? null;

  // Fetch EDHREC recommendations when commander changes
  useEffect(() => {
    if (!commanderName || deck.format !== "commander") {
      setEdhrec([]);
      return;
    }
    let cancelled = false;
    setEdhrecLoading(true);
    setEdhrecError(null);
    fetch(`/api/edhrec?commander=${encodeURIComponent(commanderName)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.error) {
          setEdhrecError(data.error);
          setEdhrec([]);
        } else {
          setEdhrec(data.recommendations ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) setEdhrecError(err.message);
      })
      .finally(() => {
        if (!cancelled) setEdhrecLoading(false);
      });
    return () => { cancelled = true; };
  }, [commanderName, deck.format]);

  const filteredEdhrec = edhrec.filter((r) =>
    r.name.toLowerCase().includes(edhrecFilter.toLowerCase()) ||
    r.category.toLowerCase().includes(edhrecFilter.toLowerCase())
  );

  const filtered = collection.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.typeLine.toLowerCase().includes(search.toLowerCase())
  );

  async function addCard(cardId: string) {
    const res = await fetch(`/api/decks/${deck.id}/cards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId, zone, quantity: 1 }),
    });
    const data = await res.json();
    if (data.ok !== false) {
      setDeck((prev) => {
        const existing = prev.cards.find((c) => c.cardId === cardId && c.zone === zone);
        if (existing) {
          return { ...prev, cards: prev.cards.map((c) => c.cardId === cardId && c.zone === zone ? { ...c, quantity: c.quantity + 1 } : c) };
        }
        const card = collection.find((c) => c.id === cardId)!;
        return { ...prev, cards: [...prev.cards, { id: data.id, cardId, quantity: 1, zone, card: { ...card, oracleText: null } }] };
      });
    }
  }

  async function removeCard(cardId: string, cardZone: string, delta = 1) {
    await fetch(`/api/decks/${deck.id}/cards`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId, zone: cardZone, delta }),
    });
    setDeck((prev) => {
      const entry = prev.cards.find((c) => c.cardId === cardId && c.zone === cardZone);
      if (!entry) return prev;
      if (entry.quantity - delta <= 0) {
        return { ...prev, cards: prev.cards.filter((c) => !(c.cardId === cardId && c.zone === cardZone)) };
      }
      return { ...prev, cards: prev.cards.map((c) => c.cardId === cardId && c.zone === cardZone ? { ...c, quantity: c.quantity - delta } : c) };
    });
  }

  async function saveName() {
    setSaving(true);
    await fetch(`/api/decks/${deck.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nameValue, format: deck.format, description: deck.description }),
    });
    setDeck((prev) => ({ ...prev, name: nameValue }));
    setEditingName(false);
    setSaving(false);
    router.refresh();
  }

  async function changeFormat(newFormat: string) {
    await fetch(`/api/decks/${deck.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: deck.name, format: newFormat, description: deck.description }),
    });
    setDeck((prev) => ({ ...prev, format: newFormat }));
  }

  function exportDecklist() {
    const zones: Record<string, DeckCardEntry[]> = {};
    for (const entry of deck.cards) {
      if (!zones[entry.zone]) zones[entry.zone] = [];
      zones[entry.zone].push(entry);
    }
    const lines: string[] = [`// ${deck.name}`, `// Formato: ${deck.format}`, ""];
    for (const [z, entries] of Object.entries(zones)) {
      lines.push(`// ${ZONE_LABELS[z] ?? z}`);
      for (const e of entries) lines.push(`${e.quantity} ${e.card.name}`);
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${deck.name}.txt`; a.click();
    URL.revokeObjectURL(url);
  }

  // Group deck cards by zone
  const byZone: Record<string, DeckCardEntry[]> = {};
  for (const entry of deck.cards) {
    if (!byZone[entry.zone]) byZone[entry.zone] = [];
    byZone[entry.zone].push(entry);
  }

  const getImg = useCallback((card: Card) => {
    try { return card.imageUris ? JSON.parse(card.imageUris).small : null; } catch { return null; }
  }, []);

  return (
    <div className="flex gap-6 h-full" style={{ minHeight: "calc(100vh - 130px)" }}>

      {/* LEFT — Card selector + EDHREC */}
      <div className="w-72 flex-shrink-0 flex flex-col gap-3">
        <div className="p-3 rounded-xl space-y-2 sticky top-4" style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}>
          {/* Tabs */}
          <div className="flex gap-1">
            <button
              onClick={() => setLeftTab("collection")}
              className="flex-1 text-xs font-semibold py-1.5 rounded-lg transition-colors"
              style={{
                backgroundColor: leftTab === "collection" ? "rgba(201,168,76,0.2)" : "transparent",
                color: leftTab === "collection" ? "var(--gold)" : "var(--muted)",
              }}
            >
              Mi Colección
            </button>
            {deck.format === "commander" && (
              <button
                onClick={() => setLeftTab("edhrec")}
                className="flex-1 text-xs font-semibold py-1.5 rounded-lg transition-colors"
                style={{
                  backgroundColor: leftTab === "edhrec" ? "rgba(192,132,252,0.2)" : "transparent",
                  color: leftTab === "edhrec" ? "#c084fc" : "var(--muted)",
                }}
              >
                EDHREC
              </button>
            )}
          </div>

          {leftTab === "collection" ? (
            <>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar carta…"
                className="w-full px-2 py-1.5 rounded-lg text-sm focus:outline-none"
                style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
              />
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg text-xs focus:outline-none"
                style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
              >
                {deck.format === "commander" && <option value="commander">Comandante</option>}
                <option value="mainboard">Mazo principal</option>
                <option value="sideboard">Sideboard</option>
              </select>

              <div className="max-h-[60vh] overflow-y-auto space-y-0.5 scrollbar-thin">
                {filtered.slice(0, 80).map((card) => {
                  const img = getImg(card);
                  const inDeck = deckCardIds.has(card.id);
                  return (
                    <div
                      key={card.id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-white/5 transition-colors relative"
                      onMouseEnter={() => setHoveredCard(card.id)}
                      onMouseLeave={() => setHoveredCard(null)}
                      onClick={() => addCard(card.id)}
                    >
                      {img && <Image src={img} alt={card.name} width={24} height={34} className="rounded flex-shrink-0" style={{ objectFit: "cover" }} />}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs truncate" style={{ color: inDeck ? "var(--gold-light)" : "var(--foreground)" }}>{card.name}</p>
                        <p className="text-xs truncate" style={{ color: "var(--muted)", fontSize: "0.6rem" }}>{card.typeLine.split("—")[0].trim()}</p>
                      </div>
                      <span className="text-xs flex-shrink-0" style={{ color: "var(--muted)" }}>{card.priceEur ? `${card.priceEur}€` : ""}</span>
                    </div>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="text-xs text-center py-4" style={{ color: "var(--muted)" }}>Sin resultados</p>
                )}
              </div>
            </>
          ) : (
            <>
              {/* EDHREC Recommendations Tab */}
              {!commanderName ? (
                <p className="text-xs text-center py-6" style={{ color: "var(--muted)" }}>
                  Añade un comandante para ver recomendaciones de EDHREC
                </p>
              ) : edhrecLoading ? (
                <div className="text-center py-8">
                  <p className="text-xs animate-pulse" style={{ color: "#c084fc" }}>Cargando recomendaciones de EDHREC…</p>
                </div>
              ) : edhrecError ? (
                <p className="text-xs text-center py-6" style={{ color: "#fca5a5" }}>
                  {edhrecError}
                </p>
              ) : (
                <>
                  <input
                    type="text"
                    value={edhrecFilter}
                    onChange={(e) => setEdhrecFilter(e.target.value)}
                    placeholder="Filtrar recomendaciones…"
                    className="w-full px-2 py-1.5 rounded-lg text-sm focus:outline-none"
                    style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)", color: "var(--foreground)" }}
                  />
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {edhrec.length} cartas populares para <span style={{ color: "#c084fc" }}>{commanderName}</span>
                  </p>
                  <div className="max-h-[60vh] overflow-y-auto space-y-0.5 scrollbar-thin">
                    {filteredEdhrec.slice(0, 100).map((rec) => {
                      const inDeck = deck.cards.some((dc) => dc.card.name === rec.name);
                      return (
                        <div
                          key={rec.name}
                          className="flex items-center gap-2 px-2 py-1.5 rounded transition-colors"
                          style={{ cursor: rec.owned ? "pointer" : "default" }}
                          onClick={() => rec.cardId && addCard(rec.cardId)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1">
                              <p
                                className="text-xs truncate"
                                style={{
                                  color: inDeck ? "var(--gold-light)" : rec.owned ? "var(--foreground)" : "var(--muted)",
                                }}
                              >
                                {rec.name}
                              </p>
                              {rec.owned && (
                                <span className="text-xs flex-shrink-0" style={{ color: "#34d399", fontSize: "0.6rem" }}>
                                  ✓
                                </span>
                              )}
                            </div>
                            <p className="text-xs truncate" style={{ color: "var(--muted)", fontSize: "0.6rem" }}>
                              {rec.category} · {rec.percentDecks}% mazos
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs font-semibold" style={{ color: rec.synergy > 0 ? "#34d399" : "#fca5a5" }}>
                              {rec.synergy > 0 ? "+" : ""}{(rec.synergy * 100).toFixed(0)}%
                            </p>
                            <p style={{ color: "var(--muted)", fontSize: "0.55rem" }}>sinergia</p>
                          </div>
                        </div>
                      );
                    })}
                    {filteredEdhrec.length === 0 && (
                      <p className="text-xs text-center py-4" style={{ color: "var(--muted)" }}>Sin resultados</p>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* CENTER — Deck list */}
      <div className="flex-1 flex flex-col gap-4 overflow-y-auto">
        {/* Deck header */}
        <div className="flex items-center gap-3 flex-wrap">
          {editingName ? (
            <div className="flex gap-2 items-center">
              <input
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveName()}
                className="px-2 py-1 rounded text-lg font-bold focus:outline-none"
                style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--gold)", color: "var(--gold-light)", minWidth: 200 }}
                autoFocus
              />
              <button onClick={saveName} disabled={saving} className="text-xs px-2 py-1 rounded" style={{ backgroundColor: "var(--gold)", color: "#111" }}>
                {saving ? "…" : "✓"}
              </button>
              <button onClick={() => setEditingName(false)} className="text-xs" style={{ color: "var(--muted)" }}>Cancelar</button>
            </div>
          ) : (
            <button onClick={() => setEditingName(true)} className="text-left hover:opacity-80">
              <h2 className="text-xl font-bold" style={{ color: "var(--gold)" }}>{deck.name} ✎</h2>
            </button>
          )}
          <select
            value={deck.format}
            onChange={(e) => changeFormat(e.target.value)}
            className="px-2 py-1 rounded-lg text-xs focus:outline-none"
            style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--foreground)" }}
          >
            {FORMAT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
          <button
            onClick={exportDecklist}
            className="ml-auto text-xs px-3 py-1.5 rounded-lg"
            style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--muted)" }}
          >
            ⬇ Exportar
          </button>
        </div>

        {/* Cards by zone */}
        {deck.cards.length === 0 ? (
          <div className="text-center py-12" style={{ color: "var(--muted)" }}>
            <p>Busca cartas en el panel izquierdo y haz click para añadirlas</p>
          </div>
        ) : (
          ["commander", "mainboard", "sideboard"].map((z) => {
            const entries = byZone[z];
            if (!entries?.length) return null;
            const total = entries.reduce((s, e) => s + e.quantity, 0);
            return (
              <div key={z}>
                <p className="text-xs font-semibold mb-2" style={{ color: "var(--muted)" }}>
                  {ZONE_LABELS[z]} ({total})
                </p>
                <div className="space-y-0.5">
                  {entries
                    .sort((a, b) => a.card.cmc - b.card.cmc || a.card.name.localeCompare(b.card.name))
                    .map((entry) => {
                      const img = getImg(entry.card);
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded group hover:bg-white/5 transition-colors"
                        >
                          {img && (
                            <Image src={img} alt={entry.card.name} width={24} height={34} className="rounded flex-shrink-0" style={{ objectFit: "cover" }} />
                          )}
                          <span className="w-5 text-center text-sm font-bold flex-shrink-0">{entry.quantity}</span>
                          <div className="flex-1 min-w-0">
                            <Link href={`/card/${entry.cardId}`} className="text-sm hover:underline truncate block" style={{ color: "var(--gold-light)" }}>
                              {entry.card.name}
                            </Link>
                            <p className="text-xs truncate" style={{ color: "var(--muted)", fontSize: "0.65rem" }}>
                              {entry.card.typeLine.split("—")[0].trim()}
                            </p>
                          </div>
                          <ManaSymbols cost={entry.card.manaCost} />
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => addCard(entry.cardId)}
                              className="w-5 h-5 rounded text-xs font-bold flex items-center justify-center"
                              style={{ backgroundColor: "rgba(201,168,76,0.2)", color: "var(--gold)" }}
                            >+</button>
                            <button
                              onClick={() => removeCard(entry.cardId, entry.zone)}
                              className="w-5 h-5 rounded text-xs font-bold flex items-center justify-center"
                              style={{ backgroundColor: "rgba(127,29,29,0.4)", color: "#fca5a5" }}
                            >−</button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* RIGHT — Stats panel */}
      <div className="w-56 flex-shrink-0">
        <div className="sticky top-4 p-4 rounded-xl" style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: "var(--muted)" }}>ESTADÍSTICAS</p>
          <DeckStats cards={deck.cards} format={deck.format} commanderId={deck.commanderId} />
        </div>
      </div>
    </div>
  );
}
