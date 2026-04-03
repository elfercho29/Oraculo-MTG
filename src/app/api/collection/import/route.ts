import { NextRequest, NextResponse } from "next/server";
import { importCardList } from "@/lib/scryfall/import";

export async function POST(req: NextRequest) {
  const { cardList } = await req.json();
  if (!cardList || typeof cardList !== "string") {
    return NextResponse.json({ error: "Se requiere una lista de cartas" }, { status: 400 });
  }

  const result = await importCardList(cardList);
  return NextResponse.json(result);
}
