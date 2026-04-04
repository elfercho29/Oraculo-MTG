"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const NAV = [
  { href: "/collection", label: "Colección", icon: "🃏" },
  { href: "/decks", label: "Mis Mazos", icon: "🎴" },
  { href: "/prices", label: "Precios", icon: "💰" },
  { href: "/agent", label: "Oráculo IA", icon: "🔮" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      if (!e.matches) setOpen(false);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  // Desktop: normal sticky sidebar
  if (!isMobile) {
    return (
      <aside
        className="w-52 flex-shrink-0 flex flex-col border-r h-screen sticky top-0"
        style={{ backgroundColor: "var(--card-bg)", borderColor: "var(--border)" }}
      >
        <SidebarContent />
      </aside>
    );
  }

  // Mobile: hamburger + drawer
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed top-3 right-3 z-50 w-10 h-10 rounded-lg flex items-center justify-center"
        style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
        aria-label="Abrir menú"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 5h14M3 10h14M3 15h14" />
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setOpen(false)}
          />
          <aside
            className="fixed top-0 left-0 z-50 w-52 h-screen flex flex-col border-r"
            style={{ backgroundColor: "var(--card-bg)", borderColor: "var(--border)" }}
          >
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
              <div>
                <h1 className="text-xl font-bold" style={{ color: "var(--gold)", fontFamily: "Georgia, serif" }}>
                  ⚡ Oráculo
                </h1>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>MTG Collection</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ color: "var(--muted)" }}
                aria-label="Cerrar menú"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 4l10 10M14 4L4 14" />
                </svg>
              </button>
            </div>
            <SidebarNav pathname={pathname} />
            <div className="p-4 text-xs" style={{ color: "var(--muted)" }}>
              Powered by Scryfall & Claude
            </div>
          </aside>
        </>
      )}
    </>
  );
}

function SidebarContent() {
  const pathname = usePathname();
  return (
    <>
      <div className="p-5 border-b" style={{ borderColor: "var(--border)" }}>
        <h1 className="text-xl font-bold" style={{ color: "var(--gold)", fontFamily: "Georgia, serif" }}>
          ⚡ Oráculo
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>MTG Collection</p>
      </div>
      <SidebarNav pathname={pathname} />
      <div className="p-4 text-xs" style={{ color: "var(--muted)" }}>
        Powered by Scryfall & Claude
      </div>
    </>
  );
}

function SidebarNav({ pathname }: { pathname: string }) {
  return (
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
  );
}
