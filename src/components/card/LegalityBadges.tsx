const FORMAT_LABELS: Record<string, string> = {
  standard: "Standard",
  pioneer: "Pioneer",
  modern: "Modern",
  legacy: "Legacy",
  vintage: "Vintage",
  commander: "Commander",
  pauper: "Pauper",
  historic: "Historic",
  explorer: "Explorer",
  brawl: "Brawl",
  oathbreaker: "Oathbreaker",
};

const STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  legal: { bg: "#14532d", text: "#86efac", label: "Legal" },
  restricted: { bg: "#713f12", text: "#fde68a", label: "Restringida" },
  not_legal: { bg: "#1f2937", text: "#6b7280", label: "No legal" },
  banned: { bg: "#7f1d1d", text: "#fca5a5", label: "Baneada" },
};

export default function LegalityBadges({ legalities }: { legalities: Record<string, string> }) {
  const formats = Object.keys(FORMAT_LABELS);

  return (
    <div className="flex flex-wrap gap-2">
      {formats.map((fmt) => {
        const status = legalities[fmt] ?? "not_legal";
        const style = STATUS_STYLE[status] ?? STATUS_STYLE.not_legal;
        const label = FORMAT_LABELS[fmt];
        return (
          <div
            key={fmt}
            className="flex flex-col items-center px-2 py-1 rounded text-xs"
            style={{ backgroundColor: style.bg }}
          >
            <span style={{ color: "var(--muted)", fontSize: "0.6rem" }}>{label}</span>
            <span style={{ color: style.text, fontWeight: 600, fontSize: "0.65rem" }}>{style.label}</span>
          </div>
        );
      })}
    </div>
  );
}
