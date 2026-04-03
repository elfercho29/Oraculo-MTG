const COLOR_MAP: Record<string, { bg: string; text: string; label: string }> = {
  W: { bg: "#f9faf4", text: "#111", label: "W" },
  U: { bg: "#0e68ab", text: "#fff", label: "U" },
  B: { bg: "#150b00", text: "#c8bfaf", label: "B" },
  R: { bg: "#d3202a", text: "#fff", label: "R" },
  G: { bg: "#00733e", text: "#fff", label: "G" },
  C: { bg: "#ccc2c0", text: "#111", label: "◇" },
  X: { bg: "#555", text: "#fff", label: "X" },
  T: { bg: "#888", text: "#fff", label: "↷" },
  Q: { bg: "#888", text: "#fff", label: "↺" },
  S: { bg: "#b0c8e0", text: "#111", label: "❄" },
};

function ManaSymbol({ sym }: { sym: string }) {
  const s = sym.toUpperCase();
  const cfg = COLOR_MAP[s];

  if (cfg) {
    return (
      <span
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold border border-black/20"
        style={{ backgroundColor: cfg.bg, color: cfg.text }}
        title={sym}
      >
        {cfg.label}
      </span>
    );
  }

  // Generic mana (numbers)
  if (/^\d+$/.test(s)) {
    return (
      <span
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold border border-black/20"
        style={{ backgroundColor: "#888", color: "#fff" }}
      >
        {s}
      </span>
    );
  }

  // Hybrid mana like W/U
  if (s.includes("/")) {
    return (
      <span
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold border border-black/20"
        style={{ backgroundColor: "#8a6c2e", color: "#fff" }}
        title={sym}
      >
        {s}
      </span>
    );
  }

  return <span className="text-xs font-mono">{`{${sym}}`}</span>;
}

export default function ManaSymbols({ cost }: { cost?: string | null }) {
  if (!cost) return null;

  // Parse {X}{2}{U}{U} → ["X","2","U","U"]
  const symbols = cost.match(/\{([^}]+)\}/g)?.map((s) => s.slice(1, -1)) ?? [];

  return (
    <span className="inline-flex items-center gap-0.5 flex-wrap">
      {symbols.map((sym, i) => (
        <ManaSymbol key={i} sym={sym} />
      ))}
    </span>
  );
}
