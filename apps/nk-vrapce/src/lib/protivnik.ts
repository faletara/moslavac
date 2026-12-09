import type { Match } from "@/types/hns";

/** Liga daje 2 susreta po sezoni, pa 3 znači barem kup ili više kategorija. */
const PRAG_SUSRETA = 3;

/**
 * Je li stranica protivnika tanka: dobiva `noindex` i izostaje iz sitemapa.
 * Tanka je kad nijedan odigrani susret nije prije početka aktivne sezone i
 * odigranih susreta ukupno ima manje od 3. `h2h` su H2H utakmice svih
 * kategorija zajedno; ista utakmica može doći iz dvije kategorije, pa se
 * spajaju po `id`.
 */
export function protivnikBezIndeksa({
  h2h,
  pocetakSezoneMs,
}: {
  h2h: Match[];
  pocetakSezoneMs: number;
}): boolean {
  const odigrane = new Map<number, Match>();

  for (const m of h2h) {
    if (m.id != null && m.liveStatus === "PLAYED") odigrane.set(m.id, m);
  }

  const imaPovijest = [...odigrane.values()].some(
    (m) => m.kickoffAtUtcMs != null && m.kickoffAtUtcMs < pocetakSezoneMs,
  );

  return !imaPovijest && odigrane.size < PRAG_SUSRETA;
}
