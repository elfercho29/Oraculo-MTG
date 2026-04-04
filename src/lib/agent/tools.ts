import { prisma } from "@/lib/prisma";
import type { Tool } from "@anthropic-ai/sdk/resources/messages";

// ─── Tool definitions (schema) ──────────────────────────────────────────────

export const TOOL_DEFINITIONS: Tool[] = [
  {
    name: "search_collection",
    description:
      "Busca cartas en la colección personal del usuario. Filtra por nombre, color, tipo, set, rareza, legalidad en un formato o rango de CMC.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Nombre parcial de la carta" },
        colors: {
          type: "array",
          items: { type: "string" },
          description: "Colores: W (blanco), U (azul), B (negro), R (rojo), G (verde), C (incoloro)",
        },
        type: { type: "string", description: "Substring del tipo, ej: 'Creature', 'Instant', 'Planeswalker'" },
        rarity: { type: "string", enum: ["common", "uncommon", "rare", "mythic"] },
        legal_in: {
          type: "string",
          description: "Formato para verificar legalidad: standard, pioneer, modern, legacy, commander, pauper",
        },
        min_cmc: { type: "number" },
        max_cmc: { type: "number" },
        limit: { type: "number", description: "Número máximo de resultados (por defecto 40)" },
      },
    },
  },
  {
    name: "get_card_details",
    description: "Obtiene todos los datos de una carta específica de la colección por nombre exacto o ID de Scryfall.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Nombre exacto de la carta" },
        id: { type: "string", description: "ID de Scryfall" },
      },
    },
  },
  {
    name: "get_collection_stats",
    description:
      "Devuelve estadísticas globales de la colección: total de cartas, distribución por color, tipos, rareza y valor estimado en EUR y USD.",
    input_schema: { type: "object" as const, properties: {} },
  },
  {
    name: "find_cards_for_format",
    description: "Encuentra todas las cartas de la colección que son legales en un formato específico.",
    input_schema: {
      type: "object" as const,
      properties: {
        format: {
          type: "string",
          enum: ["standard", "pioneer", "modern", "legacy", "vintage", "commander", "pauper", "historic"],
        },
      },
      required: ["format"],
    },
  },
  {
    name: "get_cards_by_role",
    description:
      "Encuentra cartas de la colección que cumplen un rol específico en un mazo: ramp, card_draw, removal, counterspell, board_wipe, win_condition, mana_rock, tutor, land.",
    input_schema: {
      type: "object" as const,
      properties: {
        role: {
          type: "string",
          enum: ["ramp", "card_draw", "removal", "counterspell", "board_wipe", "win_condition", "mana_rock", "tutor", "land"],
        },
        format: { type: "string", description: "Opcional: solo cartas legales en este formato" },
        color_identity: {
          type: "array",
          items: { type: "string" },
          description: "Opcional: filtra por identidad de color del comandante",
        },
      },
      required: ["role"],
    },
  },
  {
    name: "get_deck_details",
    description:
      "Obtiene el contenido completo de un mazo guardado (por nombre o ID) para analizarlo y sugerir mejoras. Devuelve todas las cartas agrupadas por zona con sus datos.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Nombre parcial o exacto del mazo" },
        id: { type: "string", description: "ID del mazo" },
      },
    },
  },
];

// ─── Tool handlers ───────────────────────────────────────────────────────────

type ToolInput = Record<string, unknown>;

export async function handleTool(name: string, input: ToolInput): Promise<unknown> {
  switch (name) {
    case "search_collection":
      return handleSearchCollection(input);
    case "get_card_details":
      return handleGetCardDetails(input);
    case "get_collection_stats":
      return handleGetCollectionStats();
    case "find_cards_for_format":
      return handleFindCardsForFormat(input);
    case "get_cards_by_role":
      return handleGetCardsByRole(input);
    case "get_deck_details":
      return handleGetDeckDetails(input);
    default:
      throw new Error(`Herramienta desconocida: ${name}`);
  }
}

async function handleSearchCollection(input: ToolInput) {
  const where: Record<string, unknown> = {};

  if (input.name) where.name = { contains: String(input.name) };
  if (input.rarity) where.rarity = String(input.rarity);

  if (Array.isArray(input.colors) && input.colors.length > 0) {
    // Match any of the colors in colorIdentity
    where.AND = (input.colors as string[]).map((c) => ({
      colorIdentity: { contains: `"${c}"` },
    }));
  }

  if (input.type) where.typeLine = { contains: String(input.type) };

  const minCmc = input.min_cmc !== undefined ? Number(input.min_cmc) : undefined;
  const maxCmc = input.max_cmc !== undefined ? Number(input.max_cmc) : undefined;
  if (minCmc !== undefined || maxCmc !== undefined) {
    where.cmc = {};
    if (minCmc !== undefined) (where.cmc as Record<string, number>).gte = minCmc;
    if (maxCmc !== undefined) (where.cmc as Record<string, number>).lte = maxCmc;
  }

  const limit = input.limit ? Math.min(Number(input.limit), 100) : 40;

  let cards = await prisma.card.findMany({
    where,
    take: limit,
    select: {
      id: true, name: true, manaCost: true, cmc: true, colors: true,
      typeLine: true, oracleText: true, setName: true, rarity: true,
      priceEur: true, priceUsd: true, legalities: true, quantity: true,
    },
  });

  // Filter by format legality
  if (input.legal_in) {
    const fmt = String(input.legal_in);
    cards = cards.filter((c) => {
      try {
        const leg = JSON.parse(c.legalities);
        return leg[fmt] === "legal";
      } catch {
        return false;
      }
    });
  }

  return cards.map((c) => ({
    ...c,
    colors: JSON.parse(c.colors),
    legalities: undefined, // omit full legalities to save tokens
  }));
}

async function handleGetCardDetails(input: ToolInput) {
  const card = await prisma.card.findFirst({
    where: input.id
      ? { id: String(input.id) }
      : { name: { contains: String(input.name ?? "") } },
  });
  if (!card) return { error: "Carta no encontrada en la colección" };

  return {
    ...card,
    colors: JSON.parse(card.colors),
    colorIdentity: JSON.parse(card.colorIdentity),
    legalities: JSON.parse(card.legalities),
    imageUris: card.imageUris ? JSON.parse(card.imageUris) : null,
  };
}

async function handleGetCollectionStats() {
  const [total, cards] = await Promise.all([
    prisma.card.aggregate({ _sum: { quantity: true }, _count: true }),
    prisma.card.findMany({
      select: { colors: true, typeLine: true, rarity: true, priceEur: true, priceUsd: true, quantity: true },
    }),
  ]);

  const colorCount: Record<string, number> = {};
  const typeCount: Record<string, number> = {};
  const rarityCount: Record<string, number> = {};
  let totalEur = 0;
  let totalUsd = 0;

  for (const c of cards) {
    const colors: string[] = JSON.parse(c.colors);
    if (colors.length === 0) {
      colorCount["Incoloro"] = (colorCount["Incoloro"] ?? 0) + c.quantity;
    } else {
      for (const col of colors) {
        colorCount[col] = (colorCount[col] ?? 0) + c.quantity;
      }
    }

    const types = ["Creature", "Instant", "Sorcery", "Enchantment", "Artifact", "Planeswalker", "Land", "Battle"];
    for (const t of types) {
      if (c.typeLine.includes(t)) {
        typeCount[t] = (typeCount[t] ?? 0) + c.quantity;
        break;
      }
    }

    rarityCount[c.rarity] = (rarityCount[c.rarity] ?? 0) + c.quantity;

    if (c.priceEur) totalEur += parseFloat(c.priceEur) * c.quantity;
    if (c.priceUsd) totalUsd += parseFloat(c.priceUsd) * c.quantity;
  }

  return {
    uniqueCards: total._count,
    totalCopies: total._sum.quantity ?? 0,
    colorDistribution: colorCount,
    typeDistribution: typeCount,
    rarityDistribution: rarityCount,
    estimatedValueEur: totalEur.toFixed(2),
    estimatedValueUsd: totalUsd.toFixed(2),
  };
}

async function handleFindCardsForFormat(input: ToolInput) {
  const format = String(input.format);
  const cards = await prisma.card.findMany({
    select: {
      id: true, name: true, manaCost: true, typeLine: true,
      legalities: true, priceEur: true, quantity: true,
    },
  });

  const legal = cards.filter((c) => {
    try {
      const leg = JSON.parse(c.legalities);
      return leg[format] === "legal";
    } catch {
      return false;
    }
  });

  return {
    format,
    totalLegal: legal.length,
    cards: legal.map((c) => ({
      id: c.id,
      name: c.name,
      manaCost: c.manaCost,
      typeLine: c.typeLine,
      priceEur: c.priceEur,
      quantity: c.quantity,
    })),
  };
}

const ROLE_KEYWORDS: Record<string, string[]> = {
  ramp: ["search your library for a basic land", "add {", "land onto the battlefield", "adds one mana", "mana dork"],
  card_draw: ["draw a card", "draw two cards", "draw cards", "draw X cards", "investigate", "surveil", "scry", "impulse"],
  removal: ["destroy target", "exile target", "deal", "damage to target creature", "-X/-X", "toughness becomes"],
  counterspell: ["counter target spell", "counter target instant", "counter target sorcery", "negate", "counter that spell"],
  board_wipe: ["destroy all", "exile all", "damage to all creatures", "each creature gets -", "return all"],
  win_condition: ["you win the game", "lose 10 life", "opponent loses", "deals combat damage to a player"],
  mana_rock: ["add {", "{T}:", "artifact", "mana"],
  tutor: ["search your library for a card", "search your library for an instant", "search your library for a sorcery"],
  land: ["Land"],
};

async function handleGetCardsByRole(input: ToolInput) {
  const role = String(input.role);
  const keywords = ROLE_KEYWORDS[role] ?? [];

  let cards = await prisma.card.findMany({
    select: {
      id: true, name: true, manaCost: true, cmc: true, typeLine: true,
      oracleText: true, legalities: true, colorIdentity: true,
      priceEur: true, quantity: true,
    },
  });

  // Filter by oracle text / type line keywords
  cards = cards.filter((c) => {
    const text = ((c.oracleText ?? "") + " " + c.typeLine).toLowerCase();
    if (role === "land") return c.typeLine.includes("Land");
    if (role === "mana_rock") {
      return c.typeLine.includes("Artifact") && (c.oracleText ?? "").includes("add {");
    }
    return keywords.some((kw) => text.includes(kw.toLowerCase()));
  });

  // Filter by format legality
  if (input.format) {
    const fmt = String(input.format);
    cards = cards.filter((c) => {
      try {
        return JSON.parse(c.legalities)[fmt] === "legal";
      } catch {
        return false;
      }
    });
  }

  // Filter by color identity
  if (Array.isArray(input.color_identity) && input.color_identity.length > 0) {
    const allowed = new Set(input.color_identity as string[]);
    cards = cards.filter((c) => {
      try {
        const ci: string[] = JSON.parse(c.colorIdentity);
        return ci.every((col) => allowed.has(col));
      } catch {
        return false;
      }
    });
  }

  return {
    role,
    count: cards.length,
    cards: cards.map((c) => ({
      id: c.id,
      name: c.name,
      manaCost: c.manaCost,
      cmc: c.cmc,
      typeLine: c.typeLine,
      priceEur: c.priceEur,
      quantity: c.quantity,
    })),
  };
}

async function handleGetDeckDetails(input: ToolInput) {
  const deck = await prisma.deck.findFirst({
    where: input.id
      ? { id: String(input.id) }
      : { name: { contains: String(input.name ?? "") } },
    include: {
      cards: {
        include: {
          card: {
            select: {
              id: true, name: true, manaCost: true, cmc: true, typeLine: true,
              oracleText: true, colors: true, colorIdentity: true, priceEur: true,
            },
          },
        },
      },
    },
  });

  if (!deck) return { error: "Mazo no encontrado" };

  const byZone: Record<string, unknown[]> = {};
  for (const dc of deck.cards) {
    if (!byZone[dc.zone]) byZone[dc.zone] = [];
    byZone[dc.zone].push({
      quantity: dc.quantity,
      name: dc.card.name,
      manaCost: dc.card.manaCost,
      cmc: dc.card.cmc,
      typeLine: dc.card.typeLine,
      oracleText: dc.card.oracleText,
      colors: JSON.parse(dc.card.colors),
      priceEur: dc.card.priceEur,
    });
  }

  const totalMain = deck.cards
    .filter((dc) => dc.zone === "mainboard")
    .reduce((s, dc) => s + dc.quantity, 0);

  return {
    id: deck.id,
    name: deck.name,
    format: deck.format,
    description: deck.description,
    totalCards: totalMain,
    cardsByZone: byZone,
  };
}
