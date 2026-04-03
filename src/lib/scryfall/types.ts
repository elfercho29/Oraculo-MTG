export interface ScryfallImageUris {
  small?: string;
  normal?: string;
  large?: string;
  art_crop?: string;
  border_crop?: string;
  png?: string;
}

export interface ScryfallPrices {
  usd?: string | null;
  usd_foil?: string | null;
  eur?: string | null;
  eur_foil?: string | null;
  tix?: string | null;
}

export interface ScryfallLegalities {
  standard?: string;
  pioneer?: string;
  modern?: string;
  legacy?: string;
  vintage?: string;
  commander?: string;
  pauper?: string;
  historic?: string;
  explorer?: string;
  alchemy?: string;
  brawl?: string;
  oathbreaker?: string;
}

export interface ScryfallCardFace {
  name: string;
  mana_cost?: string;
  type_line?: string;
  oracle_text?: string;
  power?: string;
  toughness?: string;
  loyalty?: string;
  image_uris?: ScryfallImageUris;
  colors?: string[];
}

export interface ScryfallCard {
  id: string;
  name: string;
  mana_cost?: string;
  cmc: number;
  colors?: string[];
  color_identity: string[];
  type_line: string;
  oracle_text?: string;
  power?: string;
  toughness?: string;
  loyalty?: string;
  set: string;
  set_name: string;
  collector_number: string;
  rarity: string;
  layout: string;
  card_faces?: ScryfallCardFace[];
  image_uris?: ScryfallImageUris;
  prices: ScryfallPrices;
  legalities: ScryfallLegalities;
}

export interface ScryfallCollectionResponse {
  data: ScryfallCard[];
  not_found: Array<{ name?: string; id?: string; set?: string; collector_number?: string }>;
}

export interface ScryfallError {
  object: "error";
  code: string;
  status: number;
  details: string;
}

export interface ParsedCardEntry {
  name: string;
  quantity: number;
  setCode?: string;
  collectorNumber?: string;
}
