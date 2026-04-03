"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface PriceCard {
  id: string;
  name: string;
  setName: string;
  setCode: string;
  rarity: string;
  priceUsd: string | null;
  priceEur: string | null;
  priceUsdFoil: string | null;
  priceEurFoil: string | null;
  pricesUpdatedAt: string | null;
  quantity: number;
  stale: boolean;
}

const RARITY_COLOR: Record<string, string> = {
  mythic: "#e76f22",
  rare: "#c5a441",
  uncommon: "#8fa9af",
  common: "#d0d0d0",
};

export default function PriceTable({ cards }: { cards: PriceCard[] }) {
  const [refreshing, setRefreshing] = useState(false);
  const [sortKey, setSortKey] = useState<"name" | "priceEur" | "priceUsd">("priceEur");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const router = useRouter();

  function toggleSort(k: typeof sortKey) {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(k); setSortDir("desc"); }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await fetch("/api/prices", { method: "POST" });
    setRefreshing(false);
    router.refresh();
  }

  const sorted = [...cards].sort((a, b) => {
    let va: number | string, vb: number | string;
    if (sortKey === "name") { va = a.name; vb = b.name; }
    else if (sortKey === "priceEur") { va = parseFloat(a.priceEur ?? "0"); vb = parseFloat(b.priceEur ?? "0"); }
    else { va = parseFloat(a.priceUsd ?? "0"); vb = parseFloat(b.priceUsd ?? "0"); }
    if (va < vb) return sortDir === "asc" ? -1 : 1;
    if (va > vb) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  const totalEur = cards.reduce((sum, c) => sum + (parseFloat(c.priceEur ?? "0") * c.quantity), 0);
  const totalUsd = cards.reduce((sum, c) => sum + (parseFloat(c.priceUsd ?? "0") * c.quantity), 0);
  const staleCount = cards.filter((c) => c.stale).length;

  function SortBtn({ k, label }: { k: typeof sortKey; label: string }) {
    return (
      <button onClick={() => toggleSort(k)} className="flex items-center gap-1 hover:opacity-80">
        {label} {sortKey === k ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
      </button>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex flex-wrap gap-4 items-center">
        <div
          className="px-4 py-3 rounded-xl"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
        >
          <p className="text-xs" style={{ color: "var(--muted)" }}>Valor total (EUR)</p>
          <p className="text-2xl font-bold font-mono" style={{ color: "var(--gold)" }}>
            {totalEur.toFixed(2)} €
          </p>
        </div>
        <div
          className="px-4 py-3 rounded-xl"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
        >
          <p className="text-xs" style={{ color: "var(--muted)" }}>Valor total (USD)</p>
          <p className="text-2xl font-bold font-mono">${totalUsd.toFixed(2)}</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {staleCount > 0 && (
            <p className="text-sm" style={{ color: "#fde68a" }}>
              ⚠ {staleCount} carta(s) con precios desactualizados
            </p>
          )}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 transition-opacity"
            style={{ backgroundColor: "var(--gold)", color: "#111" }}
          >
            {refreshing ? "Actualizando…" : "🔄 Actualizar precios"}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ backgroundColor: "var(--card-bg)", color: "var(--muted)", fontSize: "0.75rem" }}>
              <th className="px-4 py-2 text-left">
                <SortBtn k="name" label="Nombre" />
              </th>
              <th className="px-4 py-2 text-left">Set</th>
              <th className="px-4 py-2 text-left">Rareza</th>
              <th className="px-4 py-2 text-right">
                <SortBtn k="priceEur" label="EUR" />
              </th>
              <th className="px-4 py-2 text-right">EUR Foil</th>
              <th className="px-4 py-2 text-right">
                <SortBtn k="priceUsd" label="USD" />
              </th>
              <th className="px-4 py-2 text-right">USD Foil</th>
              <th className="px-4 py-2 text-center">Cant.</th>
              <th className="px-4 py-2 text-right">Total EUR</th>
              <th className="px-4 py-2 text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((card) => {
              const totalCardEur = parseFloat(card.priceEur ?? "0") * card.quantity;
              return (
                <tr
                  key={card.id}
                  className="border-t hover:bg-white/5 transition-colors"
                  style={{ borderColor: "var(--border)" }}
                >
                  <td className="px-4 py-2 font-medium" style={{ color: "var(--gold-light)" }}>
                    {card.name}
                  </td>
                  <td className="px-4 py-2 text-xs" style={{ color: "var(--muted)" }}>
                    {card.setCode}
                  </td>
                  <td className="px-4 py-2 text-xs font-semibold" style={{ color: RARITY_COLOR[card.rarity] }}>
                    {card.rarity}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {card.priceEur ? `${card.priceEur} €` : "–"}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs" style={{ color: "var(--muted)" }}>
                    {card.priceEurFoil ? `${card.priceEurFoil} €` : "–"}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {card.priceUsd ? `$${card.priceUsd}` : "–"}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs" style={{ color: "var(--muted)" }}>
                    {card.priceUsdFoil ? `$${card.priceUsdFoil}` : "–"}
                  </td>
                  <td className="px-4 py-2 text-center">{card.quantity}</td>
                  <td className="px-4 py-2 text-right font-mono font-semibold" style={{ color: "var(--gold-light)" }}>
                    {totalCardEur > 0 ? `${totalCardEur.toFixed(2)} €` : "–"}
                  </td>
                  <td className="px-4 py-2 text-center text-xs">
                    {card.stale ? (
                      <span title="Precios desactualizados (>24h)">⚠️</span>
                    ) : (
                      <span title="Precios actualizados" style={{ color: "#86efac" }}>✓</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {/* Total row */}
            <tr className="border-t font-bold" style={{ borderColor: "var(--border)", backgroundColor: "rgba(201,168,76,0.05)" }}>
              <td className="px-4 py-2" colSpan={8} style={{ color: "var(--gold)" }}>TOTAL</td>
              <td className="px-4 py-2 text-right font-mono" style={{ color: "var(--gold)" }}>
                {totalEur.toFixed(2)} €
              </td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
