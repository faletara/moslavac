import type { Competition, Match, TeamRanking } from "@/types/hns";
import { competitionLabel, zagrebDate } from "./format";

/**
 * Koja se sezona seniora prikazuje. Naziv natjecanja nosi sezonu ("Treća NL
 * Centar 26/27"), a stari id natjecanja i dalje vraća tablicu i utakmice.
 * Kandidati su lige seniora iz svih natjecanja momčadi (i prošlih sezona), a
 * prikazuje se najnovija sezona čim u njoj ima odigrana utakmica, a do tada
 * prethodna.
 */

/** Početna godina sezone iz naziva natjecanja: "26/27", "26./27." i "2026./2027." su 2026. */
export function sezonaIzNaziva(naziv: string): number | null {
  const m = naziv.match(/(?<!\d)(?:20)?(\d{2})\.?\/(?:20)?(\d{2})(?!\d)/);

  if (!m) return null;

  const pocetak = Number(m[1]);

  if ((pocetak + 1) % 100 !== Number(m[2])) return null;

  return 2000 + pocetak;
}

/** Sezona po kalendaru (počinje u kolovozu, kao `currentSeasonTag`): početna godina. */
export function sezonaZaDatum(nowMs: number): number {
  const d = zagrebDate(nowMs);

  return d.month >= 8 ? d.year : d.year - 1;
}

/** 2026 → "Sezona 2026./27." */
export function oznakaSezone(pocetak: number): string {
  return `Sezona ${pocetak}./${String((pocetak + 1) % 100).padStart(2, "0")}.`;
}

function bezUzrastaIKupa(naziv: string): boolean {
  return competitionLabel(naziv).isSenior && !/kup/iu.test(naziv);
}

export interface KandidatSezone {
  natjecanje: Competition & { id: number };
  pocetak: number;
}

/**
 * Natjecanja lige seniora po sezoni, najnovija prva. Liga je natjecanje koje
 * sadrži `filter` tenanta ("Treća"); bez filtra, ili kad mu ništa ne odgovara
 * (klub je promijenio rang), seniorsko natjecanje koje nije kup.
 */
export function kandidatiSezona(natjecanja: Competition[], filter: string | null): KandidatSezone[] {
  const sTerminom = natjecanja.flatMap((c): KandidatSezone[] => {
    const pocetak = sezonaIzNaziva(c.name);

    return c.id != null && pocetak != null ? [{ natjecanje: { ...c, id: c.id }, pocetak }] : [];
  });
  // HNS piše istu ligu i "TREĆA NL CENTAR 25/26", a filtar može nositi i mlađe kategorije.
  const trazeno = filter?.toLocaleLowerCase("hr");
  const poFiltru = trazeno
    ? sTerminom.filter(
        (k) => k.natjecanje.name.toLocaleLowerCase("hr").includes(trazeno) && competitionLabel(k.natjecanje.name).isSenior,
      )
    : [];
  const lige = poFiltru.length > 0 ? poFiltru : sTerminom.filter((k) => bezUzrastaIKupa(k.natjecanje.name));
  const poSezoni = new Map<number, KandidatSezone>();

  for (const k of lige) {
    if (!poSezoni.has(k.pocetak)) poSezoni.set(k.pocetak, k);
  }

  return [...poSezoni.values()].sort((a, b) => b.pocetak - a.pocetak);
}

/**
 * Najnovija sezona ako u njoj imamo odigranu utakmicu; inače prethodna, dok
 * nova nema prvo kolo (ljetna pauza, kolovoz prije prvog kola). Kad ni
 * prethodna nema odigrano, ostaje najnovija.
 */
export function odaberiSezonu<T extends { pocetak: number; odigrano: number }>(kandidati: T[]): T | null {
  const [najnovija, prethodna] = [...kandidati].sort((a, b) => b.pocetak - a.pocetak);

  if (!najnovija) return null;
  if (najnovija.odigrano > 0 || !prethodna || prethodna.odigrano === 0) return najnovija;

  return prethodna;
}

/**
 * Aktivna sezona svih kategorija: najnovija sezona u kojoj klub ima utakmicu.
 * Nova sezona postaje aktivna čim HNS objavi njezinu prvu utakmicu.
 */
export function aktivnaSezona(utakmice: Match[]): number | null {
  const sezone = utakmice.flatMap((m) => {
    const pocetak = m.competition ? sezonaIzNaziva(m.competition.name) : null;

    return pocetak == null ? [] : [pocetak];
  });

  return sezone.length > 0 ? Math.max(...sezone) : null;
}

/**
 * Natjecanja svih kategorija u zadanoj sezoni, svako jednom. Sezona je iz
 * naziva, a kad je naziv nema ("1. liga skupina A"), iz datuma naših utakmica
 * tog natjecanja (uparenih po idu). Bez ijednog od dva natjecanje ne ulazi.
 */
export function natjecanjaSezone(
  natjecanja: Competition[],
  utakmice: Match[],
  pocetak: number,
): (Competition & { id: number })[] {
  const poDatumu = new Map<number, number>();

  for (const m of utakmice) {
    const id = m.competition?.id;

    if (id != null && m.kickoffAtUtcMs != null) poDatumu.set(id, Math.max(poDatumu.get(id) ?? 0, sezonaZaDatum(m.kickoffAtUtcMs)));
  }

  const poId = new Map<number, Competition & { id: number }>();

  for (const c of natjecanja) {
    if (c.id == null || poId.has(c.id)) continue;
    if ((sezonaIzNaziva(c.name) ?? poDatumu.get(c.id)) === pocetak) poId.set(c.id, { ...c, id: c.id });
  }

  return [...poId.values()];
}

function nasRed(tablica: TeamRanking[], ourTeamId: number): TeamRanking | null {
  return tablica.find((r) => r.highlight || r.team?.id === ourTeamId) ?? null;
}

export interface Polozaj {
  mjesto: number;
  bodovi: number;
  /** "−5 do 1. mjesta", a kad smo prvi "+2 ispred 2. mjesta". */
  razlika: string | null;
}

/** Naše mjesto i bodovna razlika prema prvom (ili drugom, kad smo prvi). */
export function polozaj(tablica: TeamRanking[], ourTeamId: number): Polozaj | null {
  const nas = nasRed(tablica, ourTeamId);

  if (nas?.position == null) return null;

  const usporedni = tablica.find((r) => r.position === (nas.position === 1 ? 2 : 1));
  let razlika: string | null = null;

  if (usporedni) {
    const d = nas.points - usporedni.points;
    const broj = d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "±0";

    razlika = nas.position === 1 ? `${broj} ispred 2. mjesta` : `${broj} do 1. mjesta`;
  }

  return { mjesto: nas.position, bodovi: nas.points, razlika };
}
