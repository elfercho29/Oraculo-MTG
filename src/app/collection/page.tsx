import { prisma } from "@/lib/prisma";
import CollectionTable from "@/components/collection/CollectionTable";
import ImportForm from "@/components/collection/ImportForm";
import SingleCardSearch from "@/components/collection/SingleCardSearch";

export const metadata = { title: "Colección | Oráculo MTG" };
export const dynamic = "force-dynamic";

export default async function CollectionPage() {
  const cards = await prisma.card.findMany({ where: { quantity: { gt: 0 } }, orderBy: { name: "asc" } });
  const total = cards.reduce((s, c) => s + c.quantity, 0);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "var(--gold)" }}>Mi Colección</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          {cards.length} cartas únicas · {total} copias totales
        </p>
      </div>

      {/* Import Tabs */}
      <div
        className="rounded-xl p-5 space-y-4"
        style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
      >
        <h2 className="font-semibold" style={{ color: "var(--gold-light)" }}>Importar cartas</h2>

        <details className="group">
          <summary className="cursor-pointer text-sm font-medium py-2 list-none flex items-center gap-2" style={{ color: "var(--foreground)" }}>
            <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
            📋 Importar lista (múltiples cartas)
          </summary>
          <div className="pt-3">
            <ImportForm />
          </div>
        </details>

        <div
          className="border-t pt-4"
          style={{ borderColor: "var(--border)" }}
        >
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium py-2 list-none flex items-center gap-2" style={{ color: "var(--foreground)" }}>
              <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
              🔍 Buscar y añadir una carta
            </summary>
            <div className="pt-3">
              <SingleCardSearch />
            </div>
          </details>
        </div>
      </div>

      {/* Collection */}
      <CollectionTable cards={cards} />
    </div>
  );
}
