import { prisma } from "@/lib/prisma";
import DeckList from "@/components/decks/DeckList";

export const metadata = { title: "Mis Mazos | Oráculo MTG" };
export const dynamic = "force-dynamic";

export default async function DecksPage() {
  const decks = await prisma.deck.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { cards: true } } },
  });

  const serialized = decks.map((d) => ({
    ...d,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "var(--gold)" }}>🎴 Mis Mazos</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Construye mazos desde tu colección
        </p>
      </div>
      <DeckList decks={serialized} />
    </div>
  );
}
