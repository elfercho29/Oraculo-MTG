import { prisma } from "@/lib/prisma";
import { fetchCardCollection } from "./client";
import type { ParsedCardEntry, ScryfallCard } from "./types";

export function parseCardList(text: string): ParsedCardEntry[] {
  const lines = text.split(/\r?\n/);
  const entries: ParsedCardEntry[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("#")) continue;

    // Match formats: "2x Card Name", "2 Card Name", "Card Name x2", "Card Name"
    // Also set/collector: "Card Name (SET) 123"
    let name = trimmed;
    let quantity = 1;

    // Try "Nx " or "N " prefix
    const prefixMatch = trimmed.match(/^(\d+)[xX]?\s+(.+)/);
    if (prefixMatch) {
      quantity = parseInt(prefixMatch[1], 10);
      name = prefixMatch[2];
    } else {
      // Try " xN" suffix
      const suffixMatch = trimmed.match(/^(.+?)\s+[xX](\d+)$/);
      if (suffixMatch) {
        name = suffixMatch[1];
        quantity = parseInt(suffixMatch[2], 10);
      }
    }

    // Extract (SET) NNN pattern
    let setCode: string | undefined;
    let collectorNumber: string | undefined;
    const setMatch = name.match(/^(.+?)\s+\(([A-Z0-9]+)\)\s+(\d+.*)$/i);
    if (setMatch) {
      name = setMatch[1].trim();
      setCode = setMatch[2].toUpperCase();
      collectorNumber = setMatch[3].trim();
    }

    entries.push({ name: name.trim(), quantity, setCode, collectorNumber });
  }

  return entries;
}

export function mapScryfallCardToDb(card: ScryfallCard, quantity: number) {
  // For DFCs, the root may not have image_uris — use first face
  let imageUris = card.image_uris;
  if (!imageUris && card.card_faces?.[0]?.image_uris) {
    imageUris = card.card_faces[0].image_uris;
  }

  // For DFCs, root may not have colors
  const colors = card.colors ?? card.card_faces?.[0]?.colors ?? [];

  return {
    id: card.id,
    name: card.name,
    manaCost: card.mana_cost ?? null,
    cmc: card.cmc,
    colors: JSON.stringify(colors),
    colorIdentity: JSON.stringify(card.color_identity),
    typeLine: card.type_line,
    oracleText: card.oracle_text ?? null,
    power: card.power ?? null,
    toughness: card.toughness ?? null,
    loyalty: card.loyalty ?? null,
    setCode: card.set.toUpperCase(),
    setName: card.set_name,
    collectorNumber: card.collector_number,
    rarity: card.rarity,
    layout: card.layout,
    cardFaces: card.card_faces ? JSON.stringify(card.card_faces) : null,
    imageUris: imageUris ? JSON.stringify(imageUris) : null,
    priceUsd: card.prices.usd ?? null,
    priceEur: card.prices.eur ?? null,
    priceUsdFoil: card.prices.usd_foil ?? null,
    priceEurFoil: card.prices.eur_foil ?? null,
    pricesUpdatedAt: new Date(),
    legalities: JSON.stringify(card.legalities),
    quantity,
  };
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export async function importCardList(rawText: string): Promise<{
  imported: number;
  notFound: string[];
  errors: string[];
}> {
  const entries = parseCardList(rawText);
  const notFound: string[] = [];
  const errors: string[] = [];
  let imported = 0;

  // Build identifiers for Scryfall
  // Group by whether we have set+collector info
  const byName: ParsedCardEntry[] = [];
  const bySetNumber: ParsedCardEntry[] = [];

  for (const entry of entries) {
    if (entry.setCode && entry.collectorNumber) {
      bySetNumber.push(entry);
    } else {
      byName.push(entry);
    }
  }

  // Helper to process a batch result
  async function processBatch(entries: ParsedCardEntry[], identifiers: object[]) {
    try {
      const result = await fetchCardCollection(identifiers as Parameters<typeof fetchCardCollection>[0]);

      for (const card of result.data) {
        // Find the matching entry for quantity
        const entry = entries.find(
          (e) => e.name.toLowerCase() === card.name.toLowerCase()
            || (e.setCode && e.collectorNumber && e.setCode === card.set.toUpperCase() && e.collectorNumber === card.collector_number)
        ) ?? entries[0]; // fallback

        const data = mapScryfallCardToDb(card, entry?.quantity ?? 1);

        await prisma.card.upsert({
          where: { id: card.id },
          create: data,
          update: {
            quantity: { increment: entry?.quantity ?? 1 },
            priceUsd: data.priceUsd,
            priceEur: data.priceEur,
            priceUsdFoil: data.priceUsdFoil,
            priceEurFoil: data.priceEurFoil,
            pricesUpdatedAt: data.pricesUpdatedAt,
          },
        });
        imported++;
      }

      for (const nf of result.not_found) {
        notFound.push(nf.name ?? JSON.stringify(nf));
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  // Process name-based entries
  const nameChunks = chunkArray(byName, 75);
  for (const chunk of nameChunks) {
    const identifiers = chunk.map((e) => ({ name: e.name }));
    await processBatch(chunk, identifiers);
  }

  // Process set+number-based entries
  const setChunks = chunkArray(bySetNumber, 75);
  for (const chunk of setChunks) {
    const identifiers = chunk.map((e) => ({
      set: e.setCode!.toLowerCase(),
      collector_number: e.collectorNumber!,
    }));
    await processBatch(chunk, identifiers);
  }

  // Log the import
  await prisma.importLog.create({
    data: {
      rawInput: rawText.slice(0, 5000),
      found: imported,
      notFound: notFound.length,
      errors: errors.length > 0 ? JSON.stringify(errors) : null,
    },
  });

  return { imported, notFound, errors };
}
