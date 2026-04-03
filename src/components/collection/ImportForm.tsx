"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ImportForm() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ imported: number; notFound: string[]; errors: string[] } | null>(null);
  const router = useRouter();

  async function handleImport() {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/collection/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardList: text }),
      });
      const data = await res.json();
      setResult(data);
      router.refresh();
    } catch {
      setResult({ imported: 0, notFound: [], errors: ["Error de conexión"] });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={`Pega tu lista de cartas aquí, una por línea:\n\n4x Lightning Bolt\n2x Counterspell\nSol Ring (C21) 317\nCommander's Sphere`}
        rows={10}
        className="w-full p-3 rounded-lg text-sm font-mono resize-none focus:outline-none"
        style={{
          backgroundColor: "#0f0f13",
          color: "var(--foreground)",
          border: "1px solid var(--border)",
        }}
      />

      <div className="flex items-center gap-3">
        <button
          onClick={handleImport}
          disabled={loading || !text.trim()}
          className="px-5 py-2 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-50"
          style={{ backgroundColor: "var(--gold)", color: "#111" }}
        >
          {loading ? "Importando…" : "⬆ Importar cartas"}
        </button>
        {text && (
          <button
            onClick={() => { setText(""); setResult(null); }}
            className="text-sm"
            style={{ color: "var(--muted)" }}
          >
            Limpiar
          </button>
        )}
      </div>

      {result && (
        <div
          className="p-3 rounded-lg text-sm space-y-1"
          style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
        >
          <p style={{ color: "#86efac" }}>✓ {result.imported} carta(s) importada(s)</p>
          {result.notFound.length > 0 && (
            <div>
              <p style={{ color: "#fde68a" }}>⚠ No encontradas ({result.notFound.length}):</p>
              <ul className="ml-4 list-disc" style={{ color: "var(--muted)" }}>
                {result.notFound.slice(0, 10).map((n, i) => <li key={i}>{n}</li>)}
                {result.notFound.length > 10 && <li>…y {result.notFound.length - 10} más</li>}
              </ul>
            </div>
          )}
          {result.errors.length > 0 && (
            <p style={{ color: "#fca5a5" }}>✗ Errores: {result.errors.join(", ")}</p>
          )}
        </div>
      )}
    </div>
  );
}
