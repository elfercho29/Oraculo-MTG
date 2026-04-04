const FORMAT_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  commander: { label: "Commander", color: "#c084fc", bg: "rgba(192,132,252,0.15)" },
  modern:    { label: "Modern",    color: "#60a5fa", bg: "rgba(96,165,250,0.15)" },
  standard:  { label: "Standard", color: "#34d399", bg: "rgba(52,211,153,0.15)" },
  pioneer:   { label: "Pioneer",  color: "#fb923c", bg: "rgba(251,146,60,0.15)" },
  legacy:    { label: "Legacy",   color: "#f87171", bg: "rgba(248,113,113,0.15)" },
  vintage:   { label: "Vintage",  color: "#fbbf24", bg: "rgba(251,191,36,0.15)" },
  pauper:    { label: "Pauper",   color: "#94a3b8", bg: "rgba(148,163,184,0.15)" },
};

export default function FormatBadge({ format }: { format: string }) {
  const cfg = FORMAT_CONFIG[format] ?? { label: format, color: "#94a3b8", bg: "rgba(148,163,184,0.15)" };
  return (
    <span
      className="text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}
    >
      {cfg.label}
    </span>
  );
}

export const FORMAT_OPTIONS = Object.entries(FORMAT_CONFIG).map(([value, { label }]) => ({ value, label }));
