import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id: deckId } = await params;
  const { cardId, quantity = 1, zone = "mainboard" } = await req.json();

  if (!cardId) return NextResponse.json({ error: "cardId requerido" }, { status: 400 });

  // Upsert: si ya existe la carta en esa zona, suma la cantidad
  const existing = await prisma.deckCard.findUnique({
    where: { deckId_cardId_zone: { deckId, cardId, zone } },
  });

  let deckCard;
  if (existing) {
    deckCard = await prisma.deckCard.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + quantity },
    });
  } else {
    deckCard = await prisma.deckCard.create({
      data: { deckId, cardId, quantity, zone },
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
