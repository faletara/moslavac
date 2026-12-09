/** Sekcije početne koje postoje samo s podacima; navigacija nudi samo one koje se prikazuju. */
export type Sekcija = "sezona" | "raspored" | "momcad" | "novosti" | "shop";

/** Ono o čemu ovisi koja se sekcija prikazuje; `HomeData` ga zadovoljava. */
export interface SadrzajPocetne {
  sezona: { stats: { played: number }; tablica: readonly unknown[] } | null;
  raspored: unknown;
  igraci: readonly unknown[];
  news: readonly unknown[];
  shop: unknown;
}

export function sekcije(data: SadrzajPocetne): Set<Sekcija> {
  const s = new Set<Sekcija>();

  if (data.sezona && (data.sezona.stats.played > 0 || data.sezona.tablica.length > 0)) s.add("sezona");

  if (data.raspored) s.add("raspored");

  if (data.igraci.length > 0) s.add("momcad");

  if (data.news.length > 0) s.add("novosti");

  if (data.shop) s.add("shop");

  return s;
}
