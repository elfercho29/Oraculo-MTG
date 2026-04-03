import { prisma } from "@/lib/prisma";
import { fetchCardCollection } from "./client";

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export async function refreshAllPrices(): Promise<{ updated: number; errors: string[] }> {
  const cards = await prisma.card.findMany({ select: { id: true } });
  const errors: string[] = [];
  let updated = 0;

  const chunks = chunkArray(cards, 75);

  for (const chunk of chunks) {
    try {
      const identifiers = chunk.map((c) => ({ id: c.id }));
      const result = await fetchCardCollection(identifiers);

      for (const card of result.data) {
        await prisma.card.update({
          where: { id: card.id },
          data: {
            priceUsd: card.prices.usd ?? null,
            priceEur: card.prices.eur ?? null,
            priceUsdFoil: card.prices.usd_foil ?? null,
            priceEurFoil: card.prices.eur_foil ?? null,
            pricesUpdatedAt: new Date(),
          },
        });
        updated++;
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  return { updated, errors };
}
