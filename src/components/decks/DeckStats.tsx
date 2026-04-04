interface DeckCardEntry {
  quantity: number;
  zone: string;
  card: {
    cmc: number;
    colors: string;
    typeLine: string;
    manaCost: string | null;
  };
}

const COLOR_INFO: Record<string, { label: string; color: string }> = {
  W: { label: "Blanco", color: "#f9faf4" },
  U: { label: "Azul",   color: "#0e68ab" },
  B: { label: "Negro",  color: "#8b7355" },
  R: { label: "Rojo",   color: "#d3202a" },
  G: { label: "Verde",  color: "#00733e" },
  C: { label: "Incoloro", color: "#ccc2c0" },
};

const TYPES = ["Land", "Creature", "Instant", "Sorcery", "Enchantment", "Artifact", "Planeswalker", "Battle"];
const TYPE_ES: Record<string, string> = {
  Land: "Tierras", Creature: "Criaturas", Instant: "Instantáneos", Sorcery: "Conjuros",
  Enchantment: "Encantamientos", Artifact: "Artefactos", Planeswalker: "Planeswalkers", Battle: "Batallas",
};

export default function DeckStats({ cards, format, commanderId }: {
  cards: DeckCardEntry[];
  format: string;
  commanderId: string | null | undefined;
}) {
  const mainboard = cards.filter((c) => c.zone === "mainboard");

  // CMC curve (mainboard only, excluding lands)
  const cmcBuckets: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  for (const entry of mainboard) {
    if (entry.card.typeLine.includes("Land")) continue;
    const bucket = Math.min(Math.floor(entry.card.cmc), 6);
    cmcBuckets[bucket] = (cmcBuckets[bucket] ?? 0) + entry.quantity;
  }
  const maxCmc = Math.max(...Object.values(cmcBuckets), 1);

  // Color distribution
  const colorCount: Record<string, number> = {};
  for (const entry of mainboard) {
    try {
      const colors: string[] = JSON.parse(entry.card.colors);
      if (colors.length === 0) colorCount["C"] = (colorCount["C"] ?? 0) + entry.quantity;
      else for (const c of colors) colorCount[c] = (colorCount[c] ?? 0) + entry.quantity;
    } catch { /* skip */ }
  }

  // Type breakdown
  const typeCount: Record<string, number> = {};
  for (const entry of mainboard) {
    const t = TYPES.find((ty) => entry.card.typeLine.includes(ty)) ?? "Other";
    typeCount[t] = (typeCount[t] ?? 0) + entry.quantity;
  }

  const totalMain = mainboard.reduce((s, c) => s + c.quantity, 0);
  const totalAll = cards.reduce((s, c) => s + c.quantity, 0);

  // Commander validation
  const warnings: string[] = [];
  if (format === "commander") {
    if (totalMain > 99) warnings.push(`Demasiadas cartas en el mazo principal: ${totalMain}/99`);
    if (!commanderId) warnings.push("No has seleccionado un comandante");
    // Check singleton rule (skip basic lands)
    for (const entry of mainboard) {
      if (entry.quantity > 1 && !entry.card.typeLine.includes("Basic")) {
        warnings.push(`"${entry.card.typeLine}" tiene ${entry.quantity} copias (máx. 1 en Commander)`);
      }
    }
  }

  return (
    <div className="space-y-5">
      {/* Totals */}
      <div className="flex gap-4 flex-wrap text-sm">
        <div className="px-3 py-2 rounded-lg text-center" style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", minWidth: 70 }}>
          <p style={{ color: "var(--muted)", fontSize: "0.7rem" }}>MAZO</p>
          <p className="font-bold text-lg" style={{ color: totalMain > (format === "commander" ? 99 : 60) ? "#fca5a5" : "var(--gold)" }}>
            {totalMain}
          </p>
        </div>
        <div className="px-3 py-2 rounded-lg text-center" style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", minWidth: 70 }}>
          <p style={{ color: "var(--muted)", fontSize: "0.7rem" }}>SIDEBOARD</p>
          <p className="font-bold text-lg">{cards.filter((c) => c.zone === "sideboard").reduce((s, c) => s + c.quantity, 0)}</p>
        </div>
        <div className="px-3 py-2 rounded-lg text-center" style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", minWidth: 70 }}>
          <p style={{ color: "var(--muted)", fontSize: "0.7rem" }}>TOTAL</p>
          <p className="font-bold text-lg">{totalAll}</p>
        </div>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="p-3 rounded-lg space-y-1" style={{ backgroundColor: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)" }}>
          {warnings.map((w, i) => <p key={i} className="text-xs" style={{ color: "#fbbf24" }}>⚠ {w}</p>)}
        </div>
      )}

      {/* CMC Curve */}
      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--muted)" }}>CURVA DE MANÁ</p>
        <div className="flex items-end gap-1 h-20">
          {Object.entries(cmcBuckets).map(([cmc, count]) => (
            <div key={cmc} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-xs" style={{ color: "var(--muted)" }}>{count || ""}</span>
              <div
                className="w-full rounded-t transition-all"
                style={{
                  height: `${(count / maxCmc) * 56}px`,
                  minHeight: count > 0 ? 4 : 0,
                  backgroundColor: "var(--gold)",
                  opacity: count > 0 ? 0.8 : 0.1,
                }}
              />
              <span className="text-xs" style={{ color: "var(--muted)" }}>{cmc === "6" ? "6+" : cmc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Color distribution */}
      {Object.keys(colorCount).length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2" style={{ color: "var(--muted)" }}>COLORES</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(colorCount).sort((a, b) => b[1] - a[1]).map(([col, count]) => {
              const info = COLOR_INFO[col] ?? { label: col, color: "#888" };
              return (
                <div key={col} className="flex items-center gap-1.5 text-xs">
                  <div className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: info.color }} />
                  <span>{info.label}</span>
                  <span style={{ color: "var(--muted)" }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Type breakdown */}
      {Object.keys(typeCount).length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2" style={{ color: "var(--muted)" }}>TIPOS</p>
          <div className="space-y-1">
            {TYPES.filter((t) => typeCount[t]).map((t) => (
              <div key={t} className="flex justify-between text-xs">
                <span style={{ color: "var(--muted)" }}>{TYPE_ES[t] ?? t}</span>
                <span className="font-semibold">{typeCount[t]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
