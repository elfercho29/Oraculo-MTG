"use client";
import Image from "next/image";
import { useState } from "react";

interface CardFace {
  name: string;
  image_uris?: { normal?: string; large?: string };
}

interface Props {
  imageUris?: { normal?: string; large?: string } | null;
  cardFaces?: CardFace[] | null;
  name: string;
  size?: "normal" | "large";
}

export default function CardImage({ imageUris, cardFaces, name, size = "normal" }: Props) {
  const [faceIndex, setFaceIndex] = useState(0);

  const isDFC = cardFaces && cardFaces.length >= 2 && cardFaces[0]?.image_uris;

  let src: string | null = null;

  if (isDFC) {
    src = cardFaces[faceIndex]?.image_uris?.normal ?? cardFaces[0]?.image_uris?.normal ?? null;
  } else {
    src = imageUris?.normal ?? null;
  }

  const w = size === "large" ? 488 : 244;
  const h = size === "large" ? 680 : 340;

  if (!src) {
    return (
      <div
        className="rounded-xl flex items-center justify-center text-sm"
        style={{ width: w, height: h, backgroundColor: "var(--card-bg)", color: "var(--muted)", border: "1px solid var(--border)" }}
      >
        Sin imagen
      </div>
    );
  }

  return (
    <div className="relative" style={{ width: w }}>
      <Image
        src={src}
        alt={name}
        width={w}
        height={h}
        className="rounded-xl shadow-lg"
        style={{ objectFit: "cover" }}
        priority
      />
      {isDFC && (
        <button
          onClick={() => setFaceIndex((i) => (i === 0 ? 1 : 0))}
          className="absolute bottom-2 right-2 px-3 py-1 rounded-full text-xs font-bold shadow transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--gold)", color: "#111" }}
        >
          🔄 Girar
        </button>
      )}
    </div>
  );
}
