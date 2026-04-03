import { prisma } from "@/lib/prisma";
import PriceTable from "@/components/prices/PriceTable";

export const metadata = { title: "Precios | Oráculo MTG" };
export const dynamic = "force-dynamic";

export default async function PricesPage() {
  const cards = await prisma.card.findMany({
    orderBy: { priceEur: "desc" },
    select: {
      id: true, name: true, setName: true, setCode: true, rarity: true,
      priceUsd: true, priceEur: true, priceUsdFoil: true, priceEurFoil: true,
      pricesUpdatedAt: true, quantity: true,
    },
  });

  const now = new Date();
  const STALE_MS = 24 * 60 * 60 * 1000;

  const cardsWithStale = cards.map((c) => ({
    ...c,
    pricesUpdatedAt: c.pricesUpdatedAt?.toISOString() ?? null,
    stale: !c.pricesUpdatedAt || now.getTime() - c.pricesUpdatedAt.getTime() > STALE_MS,
  }));

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "var(--gold)" }}>Precios</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Precios desde Scryfall (EUR = Cardmarket, USD = TCGPlayer)
        </p>
      </div>
      <PriceTable cards={cardsWithStale} />
    </div>
  );
}
