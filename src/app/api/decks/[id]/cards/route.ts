import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchCardByName } from "@/lib/scryfall/client";
import { mapScryfallCardToDb } from "@/lib/scryfall/import";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id: deckId } = await params;
  const { cardId, cardName, quantity = 1, zone = "mainboard" } = await req.json();

  let resolvedCardId = cardId;

  // If no cardId but we have a cardName, fetch from Scryfall and create Card with quantity 0
  if (!resolvedCardId && cardName) {
    try {
      const scryfallCard = await fetchCardByName(cardName);
      const data = mapScryfallCardToDb(scryfallCard, 0);

      await prisma.card.upsert({
        where: { id: scryfallCard.id },
        create: data,
        update: {
          // Don't change quantity — card might already be owned
          priceUsd: data.priceUsd,
          priceEur: data.priceEur,
          pricesUpdatedAt: data.pricesUpdatedAt,
        },
      });

      resolvedCardId = scryfallCard.id;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error buscando carta";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  if (!resolvedCardId) {
    return NextResponse.json({ error: "cardId o cardName requerido" }, { status: 400 });
  }

  // Upsert: si ya existe la carta en esa zona, suma la cantidad
  const existing = await prisma.deckCard.findUnique({
    where: { deckId_cardId_zone: { deckId, cardId: resolvedCardId, zone } },
  });

  let deckCard;
  if (existing) {
    deckCard = await prisma.deckCard.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + quantity },
      include: { card: true },
    });
  } else {
    deckCard = await prisma.deckCard.create({
      data: { deckId, cardId: resolvedCardId, quantity, zone },
      include: { card: true },
    });
  }

  // Bump updatedAt on the deck
  await prisma.deck.update({ where: { id: deckId }, data: { updatedAt: new Date() } });

  return NextResponse.json(deckCard, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { id: deckId } = await params;
  const { cardId, zone = "mainboard", delta } = await req.json();

  const existing = await prisma.deckCard.findUnique({
    where: { deckId_cardId_zone: { deckId, cardId, zone } },
  });
  if (!existing) return NextResponse.json({ error: "Carta no encontrada en el mazo" }, { status: 404 });

  if (delta && existing.quantity - delta > 0) {
    await prisma.deckCard.update({
      where: { id: existing.id },
      data: { quantity: { decrement: delta } },
    });
  } else {
    await prisma.deckCard.delete({ where: { id: existing.id } });
  }

  await prisma.deck.update({ where: { id: deckId }, data: { updatedAt: new Date() } });
  return NextResponse.json({ ok: true });
}
