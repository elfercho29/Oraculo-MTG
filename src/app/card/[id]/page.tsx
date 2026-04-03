import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import CardImage from "@/components/card/CardImage";
import ManaSymbols from "@/components/card/ManaSymbols";
import LegalityBadges from "@/components/card/LegalityBadges";

export const dynamic = "force-dynamic";

export default async function CardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await prisma.card.findUnique({ where: { id } });
  if (!card) notFound();

  const imageUris = card.imageUris ? JSON.parse(card.imageUris) : null;
  const cardFaces = card.cardFaces ? JSON.parse(card.cardFaces) : null;
  const legalities = JSON.parse(card.legalities);
  const colors: string[] = JSON.parse(card.colors);

  const RARITY_COLOR: Record<string, string> = {
    mythic: "#e76f22",
    rare: "#c5a441",
    uncommon: "#8fa9af",
    common: "#d0d0d0",
  };

  const COLOR_NAME: Record<string, string> = {
    W: "Blanco", U: "Azul", B: "Negro", R: "Rojo", G: "Verde",
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Back */}
      <Link href="/collection" className="text-sm mb-4 inline-block hover:underline" style={{ color: "var(--muted)" }}>
        ← Volver a la colección
      </Link>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Image */}
        <div className="flex-shrink-0 flex flex-col items-center gap-3">
          <CardImage
            imageUris={imageUris}
            cardFaces={cardFaces}
            name={card.name}
            size="normal"
          />
          <div className="text-sm text-center" style={{ color: "var(--muted)" }}>
            {card.quantity > 1 && (
              <span className="px-2 py-0.5 rounded-full text-xs" style={{ backgroundColor: "rgba(201,168,76,0.2)", color: "var(--gold)" }}>
                {card.quantity} copias
              </span>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-5">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold" style={{ color: "var(--gold)" }}>{card.name}</h1>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <ManaSymbols cost={card.manaCost} />
              {colors.length > 0 && (
                <span className="text-sm" style={{ color: "var(--muted)" }}>
                  {colors.map((c) => COLOR_NAME[c] ?? c).join(", ")}
                </span>
              )}
            </div>
          </div>

          {/* Type + Set */}
          <div
            className="p-4 rounded-xl space-y-2"
            style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
          >
            <div className="flex gap-4 flex-wrap text-sm">
              <div>
                <span style={{ color: "var(--muted)" }}>Tipo</span>
                <p className="font-medium">{card.typeLine}</p>
              </div>
              <div>
                <span style={{ color: "var(--muted)" }}>Set</span>
                <p className="font-medium">{card.setName} ({card.setCode.toUpperCase()})</p>
              </div>
              <div>
                <span style={{ color: "var(--muted)" }}>Rareza</span>
                <p className="font-semibold" style={{ color: RARITY_COLOR[card.rarity] }}>
                  {card.rarity === "mythic" ? "Mítica"
                    : card.rarity === "rare" ? "Rara"
                      : card.rarity === "uncommon" ? "Infrecuente"
                        : "Común"}
                </p>
              </div>
              {card.cmc > 0 && (
                <div>
                  <span style={{ color: "var(--muted)" }}>CMC</span>
                  <p className="font-medium">{card.cmc}</p>
                </div>
              )}
            </div>

            {/* Stats for creatures/planeswalkers */}
            {(card.power || card.toughness) && (
              <div className="flex gap-2 items-center">
                <span style={{ color: "var(--muted)" }} className="text-sm">Fuerza/Resistencia:</span>
                <span className="font-bold text-lg">{card.power}/{card.toughness}</span>
              </div>
            )}
            {card.loyalty && (
              <div className="flex gap-2 items-center">
                <span style={{ color: "var(--muted)" }} className="text-sm">Lealtad inicial:</span>
                <span className="font-bold text-lg">{card.loyalty}</span>
              </div>
            )}
          </div>

          {/* Oracle text */}
          {card.oracleText && (
            <div
              className="p-4 rounded-xl"
              style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
            >
              <p className="text-xs font-semibold mb-2" style={{ color: "var(--muted)" }}>TEXTO ORACLE</p>
              <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ fontFamily: "Georgia, serif" }}>
                {card.oracleText}
              </p>
            </div>
          )}

          {/* DFC faces text */}
          {cardFaces && cardFaces.length >= 2 && (
            <div
              className="p-4 rounded-xl space-y-3"
              style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
            >
              {cardFaces.map((face: { name: string; type_line?: string; oracle_text?: string; power?: string; toughness?: string; loyalty?: string }, i: number) => (
                <div key={i}>
                  <p className="font-semibold text-sm" style={{ color: "var(--gold-light)" }}>{face.name}</p>
                  {face.type_line && <p className="text-xs" style={{ color: "var(--muted)" }}>{face.type_line}</p>}
                  {face.oracle_text && <p className="text-sm mt-1 whitespace-pre-wrap">{face.oracle_text}</p>}
                  {(face.power || face.toughness) && (
                    <p className="text-sm font-bold mt-1">{face.power}/{face.toughness}</p>
                  )}
                  {face.loyalty && <p className="text-sm mt-1">Lealtad: {face.loyalty}</p>}
                  {i < cardFaces.length - 1 && (
                    <hr className="mt-3" style={{ borderColor: "var(--border)" }} />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Prices */}
          <div
            className="p-4 rounded-xl"
            style={{ backgroundColor: "var(--card-bg)", border: "1px solid var(--border)" }}
          >
            <p className="text-xs font-semibold mb-3" style={{ color: "var(--muted)" }}>PRECIOS</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: "EUR (Cardmarket)", value: card.priceEur, unit: "€" },
                { label: "EUR Foil", value: card.priceEurFoil, unit: "€" },
                { label: "USD (TCGPlayer)", value: card.priceUsd, unit: "$", prefix: true },
                { label: "USD Foil", value: card.priceUsdFoil, unit: "$", prefix: true },
              ].map(({ label, value, unit, prefix }) => (
                <div key={label}>
                  <p style={{ color: "var(--muted)", fontSize: "0.7rem" }}>{label}</p>
                  <p className="font-bold font-mono">
                    {value
                      ? prefix ? `${unit}${value}` : `${value} ${unit}`
                      : "–"}
                  </p>
                </div>
              ))}
            </div>
            {card.pricesUpdatedAt && (
              <p className="text-xs mt-2" style={{ color: "var(--muted)" }}>
                Actualizado: {new Date(card.pricesUpdatedAt).toLocaleDateString("es-ES")}
              </p>
            )}
          </div>

          {/* Legalities */}
          <div>
            <p className="text-xs font-semibold mb-2" style={{ color: "var(--muted)" }}>LEGALIDAD POR FORMATO</p>
            <LegalityBadges legalities={legalities} />
          </div>
        </div>
      </div>
    </div>
  );
}
