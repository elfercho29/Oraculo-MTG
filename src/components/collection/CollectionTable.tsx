"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ManaSymbols from "@/components/card/ManaSymbols";

interface Card {
  id: string;
  name: string;
  manaCost: string | null;
  cmc: number;
  colors: string;
  typeLine: string;
  setName: string;
  setCode: string;
  rarity: string;
  imageUris: string | null;
  priceEur: string | null;
  priceUsd: string | null;
  quantity: number;
}

const RARITY_COLOR: Record<string, string> = {
  mythic: "#e76f22",
  rare: "#c5a441",
  uncommon: "#8fa9af",
  common: "#d0d0d0",
};

const COLOR_ICONS: Record<string, string> = {
  W: "☀️", U: "💧", B: "💀", R: "🔥", G: "🌲",
};

export default function CollectionTable({ cards }: { cards: Card[] }) {
  const [search, setSearch] = useState("");
  const [filterColor, setFilterColor] = useState("");
  const [filterRarity, setFilterRarity] = useState("");
  const [sortKey, setSortKey] = useState<"name" | "cmc" | "priceEur">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const router = useRouter();

  function toggleSort(key: typeof sortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const filtered = cards
    .filter((c) => {
      const colors: string[] = JSON.parse(c.colors);
      const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.typeLine.toLowerCase().includes(search.toLowerCase());
      const matchColor = !filterColor || colors.includes(filterColor);
      const matchRarity = !filterRarity || c.rarity === filterRarity;
      return matchSearch && matchColor && matchRarity;
    })
    .sort((a, b) => {
      let va: number | string, vb: number | string;
      if (sortKey === "name") { va = a.name; vb = b.name; }
      else if (sortKey === "cmc") { va = a.cmc; vb = b.cmc; }
      else { va = parseFloat(a.priceEur ?? "0"); vb = parseFloat(b.priceEur ?? "0"); }
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar "${name}" de la colección?`)) return;
    await fetch("/api/collection", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  function SortHeader({ label, k }: { label: string; k: typeof sortKey }) {
    return (
      <button onClick={() => toggleSort(k)} className="flex items-center gap-1 hover:opacity-80">
        {label} {sortKey === k ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
      </button>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Buscar carta o tipo…"
          className="px-3 py-1.5 rounded-lg text-sm focus:outline-none"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--foreground)" }}
        />

        <div className="flex gap-1">
          {["W", "U", "B", "R", "G"].map((c) => (
            <button
              key={c}
              onClick={() => setFilterColor(filterColor === c ? "" : c)}
              className="w-8 h-8 rounded-full text-sm font-bold border-2 transition-transform hover:scale-110"
              style={{
                borderColor: filterColor === c ? "var(--gold)" : "transparent",
                opacity: filterColor && filterColor !== c ? 0.4 : 1,
              }}
              title={c}
            >
              {COLOR_ICONS[c]}
            </button>
          ))}
        </div>

        <select
          value={filterRarity}
          onChange={(e) => setFilterRarity(e.target.value)}
          className="px-3 py-1.5 rounded-lg text-sm focus:outline-none"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--foreground)" }}
        >
          <option value="">Todas las rarezas</option>
          <option value="mythic">Mítica</option>
          <option value="rare">Rara</option>
          <option value="uncommon">Infrecuente</option>
          <option value="common">Común</option>
        </select>

        <span className="text-sm ml-auto" style={{ color: "var(--muted)" }}>
          {filtered.length} carta{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ backgroundColor: "var(--card-bg)", color: "var(--muted)", fontSize: "0.75rem" }}>
              <th className="px-3 py-2 text-left w-10"></th>
              <th className="px-3 py-2 text-left">
                <SortHeader label="Nombre" k="name" />
              </th>
              <th className="px-3 py-2 text-left">Tipo</th>
              <th className="px-3 py-2 text-left">
                <SortHeader label="CMC" k="cmc" />
              </th>
              <th className="px-3 py-2 text-left">Set</th>
              <th className="px-3 py-2 text-left">Rareza</th>
              <th className="px-3 py-2 text-right">
                <SortHeader label="EUR" k="priceEur" />
              </th>
              <th className="px-3 py-2 text-center">Cantidad</th>
              <th className="px-3 py-2 text-center">Acción</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center" style={{ color: "var(--muted)" }}>
                  {cards.length === 0
                    ? "Tu colección está vacía. Importa cartas para empezar."
                    : "No hay cartas que coincidan con los filtros."}
                </td>
              </tr>
            ) : (
              filtered.map((card) => {
                const imgUris = card.imageUris ? JSON.parse(card.imageUris) : null;
                const smallImg = imgUris?.small;
                return (
                  <tr
                    key={card.id}
                    className="border-t transition-colors hover:bg-white/5"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <td className="px-3 py-1">
                      {smallImg && (
                        <Image
                          src={smallImg}
                          alt={card.name}
                          width={36}
                          height={50}
                          className="rounded shadow"
                          style={{ objectFit: "cover" }}
                        />
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/card/${card.id}`}
                        className="font-medium hover:underline"
                        style={{ color: "var(--gold-light)" }}
                      >
                        {card.name}
                      </Link>
                      <div className="mt-0.5">
                        <ManaSymbols cost={card.manaCost} />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
                      {card.typeLine.split(" — ")[0]}
                    </td>
                    <td className="px-3 py-2 text-center">{card.cmc || "–"}</td>
                    <td className="px-3 py-2 text-xs">
                      <span title={card.setName}>{card.setCode}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className="text-xs font-semibold px-1.5 py-0.5 rounded"
                        style={{ color: RARITY_COLOR[card.rarity] ?? "#ccc" }}
                      >
                        {card.rarity === "mythic" ? "Mítica"
                          : card.rarity === "rare" ? "Rara"
                            : card.rarity === "uncommon" ? "Infrecuente"
                              : "Común"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-sm">
                      {card.priceEur ? `${card.priceEur} €` : "–"}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span className="font-semibold">{card.quantity}</span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        onClick={() => handleDelete(card.id, card.name)}
                        className="text-xs px-2 py-1 rounded transition-opacity hover:opacity-80"
                        style={{ backgroundColor: "#7f1d1d", color: "#fca5a5" }}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
