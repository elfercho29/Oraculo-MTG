import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

function sanitizeCommanderName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[',]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface EdhrecCard {
  name: string;
  synergy: number;
  inclusion: number;
  potential_decks: number;
  sanitized: string;
}

interface EdhrecCardlist {
  header: string;
  tag: string;
  cardviews: EdhrecCard[];
}

export async function GET(req: NextRequest) {
  const commander = req.nextUrl.searchParams.get("commander");
  if (!commander) {
    return Response.json({ error: "Falta el parámetro commander" }, { status: 400 });
  }

  const sanitized = sanitizeCommanderName(commander);

  try {
    const res = await fetch(
      `https://json.edhrec.com/pages/commanders/${sanitized}.json`,
      { next: { revalidate: 3600 } } // cache 1 hour
    );

    if (!res.ok) {
      return Response.json(
        { error: `Comandante "${commander}" no encontrado en EDHREC` },
        { status: 404 }
      );
    }

    const data = await res.json();
    const cardlists: EdhrecCardlist[] = data.container?.json_dict?.cardlists ?? [];

    // Flatten all recommended cards
    const recommendations: Array<{
      name: string;
      synergy: number;
      inclusion: number;
      percentDecks: number;
      category: string;
    }> = [];

    for (const list of cardlists) {
      for (const card of list.cardviews ?? []) {
        const pct = card.potential_decks > 0
          ? Math.round((card.inclusion / card.potential_decks) * 100)
          : 0;
        recommendations.push({
          name: card.name,
          synergy: card.synergy,
          inclusion: card.inclusion,
          percentDecks: pct,
          category: list.header,
        });
      }
    }

    // Sort by synergy descending
    recommendations.sort((a, b) => b.synergy - a.synergy);

    // Cross-reference with user's collection
    const cardNames = recommendations.map((r) => r.name);
    const ownedCards = await prisma.card.findMany({
      where: { name: { in: cardNames } },
      select: { name: true, id: true, quantity: true, priceEur: true },
    });
    const ownedMap = new Map(ownedCards.map((c) => [c.name, c]));

    const result = recommendations.map((r) => {
      const owned = ownedMap.get(r.name);
      return {
        ...r,
        owned: !!owned && (owned.quantity ?? 0) > 0,
        cardId: owned?.id ?? null,
        quantity: owned?.quantity ?? 0,
        priceEur: owned?.priceEur ?? null,
      };
    });

    return Response.json({
      commander: commander,
      totalDecks: data.container?.json_dict?.num_decks_avg ?? 0,
      recommendations: result,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error desconocido";
    return Response.json({ error: msg }, { status: 500 });
  }
}
