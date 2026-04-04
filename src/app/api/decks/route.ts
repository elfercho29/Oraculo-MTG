import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const decks = await prisma.deck.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { cards: true } } },
  });
  return NextResponse.json(decks);
}

export async function POST(req: NextRequest) {
  const { name, format, description, commanderId } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Nombre requerido" }, { status: 400 });

  const deck = await prisma.deck.create({
    data: { name: name.trim(), format: format ?? "commander", description, commanderId },
  });
  return NextResponse.json(deck, { status: 201 });
}
