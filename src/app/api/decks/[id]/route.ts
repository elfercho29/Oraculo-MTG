import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const deck = await prisma.deck.findUnique({
    where: { id },
    include: {
      cards: {
        include: { card: true },
        orderBy: { zone: "asc" },
      },
    },
  });
  if (!deck) return NextResponse.json({ error: "Mazo no encontrado" }, { status: 404 });
  return NextResponse.json(deck);
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const { name, format, description, commanderId } = await req.json();
  const deck = await prisma.deck.update({
    where: { id },
    data: { name, format, description, commanderId },
  });
  return NextResponse.json(deck);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  await prisma.deck.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
