import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DeckBuilder from "@/components/decks/DeckBuilder";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deck = await prisma.deck.findUnique({ where: { id }, select: { name: true } });
  return { title: deck ? `${deck.name} | Oráculo MTG` : "Mazo | Oráculo MTG" };
}

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [deck, collection] = await Promise.all([
    prisma.deck.findUnique({
      where: { id },
      include: {
        cards: {
          include: { card: true },
          orderBy: { card: { cmc: "asc" } },
        },
      },
    }),
    prisma.card.findMany({
      where: { quantity: { gt: 0 } },
      select: {
        id: true,
        name: true,
        manaCost: true,
        cmc: true,
        colors: true,
        typeLine: true,
        imageUris: true,
        priceEur: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!deck) notFound();

  const serializedDeck = {
    id: deck.id,
    name: deck.name,
    format: deck.format,
    description: deck.description,
    commanderId: deck.commanderId,
    cards: deck.cards.map((dc) => ({
      id: dc.id,
      cardId: dc.cardId,
      quantity: dc.quantity,
      zone: dc.zone,
      card: {
        id: dc.card.id,
        name: dc.card.name,
        manaCost: dc.card.manaCost,
        cmc: dc.card.cmc,
        colors: dc.card.colors,
        typeLine: dc.card.typeLine,
        imageUris: dc.card.imageUris,
        priceEur: dc.card.priceEur,
        oracleText: dc.card.oracleText,
        quantity: dc.card.quantity,
      },
    })),
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      <DeckBuilder deck={serializedDeck} collection={collection} />
    </div>
  );
}
