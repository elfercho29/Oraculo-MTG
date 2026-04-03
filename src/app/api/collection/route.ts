import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sort = searchParams.get("sort") ?? "name";
  const order = (searchParams.get("order") ?? "asc") as "asc" | "desc";
  const search = searchParams.get("search") ?? "";
  const color = searchParams.get("color") ?? "";
  const rarity = searchParams.get("rarity") ?? "";
  const setCode = searchParams.get("set") ?? "";

  const orderBy: Record<string, "asc" | "desc"> = {};
  const allowedSorts = ["name", "cmc", "rarity", "setCode", "priceEur", "priceUsd"];
  orderBy[allowedSorts.includes(sort) ? sort : "name"] = order;

  const where: Record<string, unknown> = {};
  if (search) where.name = { contains: search };
  if (rarity) where.rarity = rarity;
  if (setCode) where.setCode = setCode;
  if (color) where.colorIdentity = { contains: `"${color}"` };

  const cards = await prisma.card.findMany({ where, orderBy });
  return NextResponse.json(cards);
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "ID requerido" }, { status: 400 });
  await prisma.card.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
