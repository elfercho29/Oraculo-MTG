const SCRYFALL_BASE = "https://api.scryfall.com";
const MIN_DELAY_MS = 100;

let lastRequestTime = 0;

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function scryfallFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_DELAY_MS) {
    await delay(MIN_DELAY_MS - elapsed);
  }
  lastRequestTime = Date.now();

  const res = await fetch(`${SCRYFALL_BASE}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "User-Agent": "Oraculo/1.0 (MTG Collection Manager)",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ details: res.statusText }));
    throw new Error(`Scryfall API error ${res.status}: ${err.details ?? res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export async function fetchCardByName(name: string) {
  return scryfallFetch<import("./types").ScryfallCard>(
    `/cards/named?fuzzy=${encodeURIComponent(name)}`
  );
}

export async function fetchCardCollection(
  identifiers: Array<{ name?: string; id?: string; set?: string; collector_number?: string }>
): Promise<import("./types").ScryfallCollectionResponse> {
  return scryfallFetch("/cards/collection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifiers }),
  });
}
