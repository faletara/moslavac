import type { Match } from "@/types/hns";
import { competitionLabel, formatDanKratko, formatKickoff, formatRound, imaSatnicu, naslovVijesti, shortTeamName } from "../format";
import { natpisStanja, stanjeUtakmice } from "../utakmica";

/**
 * Odluke OG kartica bez crtanja: što stoji na sredini, kako se ime skrati i
 * koliko je slovo veliko. Crtanje je u `okvir.tsx` i `kartice.tsx`.
 */

/** Tekst na kartici sa slovom koje mu odgovara (px). */
export interface TekstKartice {
  tekst: string;
  velicina: number;
}

export interface VrhUtakmice {
  kategorija: string | null;
  stavke: string[];
}

export type Sredina =
  | { vrsta: "rezultat"; doma: number; gost: number; natpis: string }
  | { vrsta: "termin"; dan: string | null; sat: string | null; natpis: string };

/** Rezultat na pločicama kad je utakmica odigrana ili u tijeku, inače termin. */
export function sredinaUtakmice(m: Match): Sredina {
  const stanje = stanjeUtakmice(m);
  const { home, away } = m.score;

  if ((stanje === "pregled" || stanje === "uzivo") && home.current != null && away.current != null) {
    return { vrsta: "rezultat", doma: home.current, gost: away.current, natpis: natpisStanja(m) };
  }

  const ms = m.kickoffAtUtcMs;

  return {
    vrsta: "termin",
    dan: ms != null ? formatDanKratko(ms) : null,
    sat: ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null,
    natpis: natpisStanja(m),
  };
}

/**
 * Ime kluba ispod grba (stupac od 340 px, Space Grotesk 700 u verzalu): kratko
 * ime kao na heroju, a slovo se smanji da duže ime stane u dva retka.
 */
export function imeTima(naziv: string): TekstKartice {
  const tekst = shortTeamName(naziv);
  const velicina = tekst.length <= 8 ? 64 : tekst.length <= 13 ? 52 : 40;

  return { tekst, velicina };
}

/** Oznaka kategorije i natjecanje s kolom, kao `VrhDvoboja` na heroju utakmice. */
export function vrhUtakmice(m: Match): VrhUtakmice {
  const label = m.competition ? competitionLabel(m.competition.name) : null;

  return {
    kategorija: label?.category ?? null,
    stavke: [label?.competition, formatRound(m.round)].filter((s): s is string => Boolean(s)),
  };
}

/** Najviše znakova naslova na kartici: tri retka najmanjeg slova. */
const NASLOV_NAJVISE = 90;

/** Naslov novosti na traci preko naslovne slike; predug se skrati na granici riječi. */
export function naslovKartice(naslov: string): TekstKartice {
  const cijeli = naslovVijesti(naslov).replace(/\s+/gu, " ");

  const tekst =
    cijeli.length <= NASLOV_NAJVISE
      ? cijeli
      : `${cijeli.slice(0, cijeli.lastIndexOf(" ", NASLOV_NAJVISE)).replace(/[\s,;:–-]+$/u, "")}…`;

  const velicina = tekst.length <= 36 ? 76 : tekst.length <= 64 ? 60 : 48;

  return { tekst, velicina };
}

/** Slovo naziva natjecanja ili kategorije u lijevom stupcu (oko 640 px, do tri retka). */
export function naslovNatjecanja(naziv: string): number {
  return naziv.length <= 16 ? 112 : naziv.length <= 24 ? 88 : 64;
}
