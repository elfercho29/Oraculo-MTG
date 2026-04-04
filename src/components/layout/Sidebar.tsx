"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/collection", label: "Colección", icon: "🃏" },
  { href: "/decks", label: "Mis Mazos", icon: "🎴" },
  { href: "/prices", label: "Precios", icon: "💰" },
  { href: "/agent", label: "Oráculo IA", icon: "🔮" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="w-52 flex-shrink-0 flex flex-col border-r h-screen sticky top-0"
      style={{ backgroundColor: "var(--card-bg)", borderColor: "var(--border)" }}
    >
      {/* Logo */}
      <div className="p-5 border-b" style={{ borderColor: "var(--border)" }}>
        <h1 className="text-xl font-bold" style={{ color: "var(--gold)", fontFamily: "Georgia, serif" }}>
          ⚡ Oráculo
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>MTG Collection</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV.map(({ href, label, icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors"
              style={{
                backgroundColor: active ? "rgba(201,168,76,0.15)" : "transparent",
                color: active ? "var(--gold-light)" : "var(--foreground)",
                borderLeft: active ? "2px solid var(--gold)" : "2px solid transparent",
              }}
            >
              <span>{icon}</span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 text-xs" style={{ color: "var(--muted)" }}>
        Powered by Scryfall & Claude
      </div>
    </aside>
  );
}
