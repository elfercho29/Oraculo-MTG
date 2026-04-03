import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { refreshAllPrices } from "@/lib/scryfall/prices";

export async function GET() {
  const cards = await prisma.card.findMany({
    orderBy: { priceEur: "desc" },
    select: {
      id: true,
      name: true,
      setName: true,
      setCode: true,
      rarity: true,
      priceUsd: true,
      priceEur: true,
      priceUsdFoil: true,
      priceEurFoil: true,
      pricesUpdatedAt: true,
      quantity: true,
    },
  });

  const now = new Date();
  const STALE_MS = 24 * 60 * 60 * 1000;

  const cardsWithStale = cards.map((c) => ({
    ...c,
    stale: !c.pricesUpdatedAt || now.getTime() - new Date(c.pricesUpdatedAt).getTime() > STALE_MS,
  }));

  return NextResponse.json(cardsWithStale);
}

export async function POST() {
  const result = await refreshAllPrices();
  return NextResponse.json(result);
}
