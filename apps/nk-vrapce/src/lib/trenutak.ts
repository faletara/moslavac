import { isCalledOff, isFinished } from "@/lib/hns/matchStatus";
import type { Match } from "@/types/hns";
import { competitionLabel, zagrebDate, zagrebDayKey } from "./format";

/**
 * Što početna pokazuje u ovom trenutku: koja utakmica seniora ide u heroja i
 * koje utakmice idu u raspored. Čiste funkcije, ulaz su utakmice i `nowMs`.
 */

const SAT = 3_600_000;
const DAN = 24 * SAT;

/** Utakmica bez statusa uživo nakon početka ostaje "sljedeća" ovoliko dugo. */
const U_TIJEKU_MS = 3 * SAT;
/** Procijenjeni kraj utakmice, od početka; HNS ne daje vrijeme kraja. */
const KRAJ_MS = 2 * SAT;
/** Rezultat ostaje glavni toliko nakon kraja. */
const REZULTAT_MS = 3 * DAN;

const RASPORED_MS = 7 * DAN;
const RASPORED_REZERVA = 5;

function jeSeniorska(m: Match): boolean {
  return competitionLabel(m.competition?.name ?? "").isSenior;
}

const poPocetku = (a: Match, b: Match) => (a.kickoffAtUtcMs ?? 0) - (b.kickoffAtUtcMs ?? 0);

/** Neodigrana utakmica koja još dolazi ili je počela prije manje od 3 sata. */
function dolazi(m: Match, nowMs: number): boolean {
  return m.kickoffAtUtcMs != null && !isFinished(m) && m.kickoffAtUtcMs + U_TIJEKU_MS >= nowMs;
}

export function zadnjaSeniora(matches: Match[]): Match | null {
  return (
    matches
      .filter((m) => jeSeniorska(m) && isFinished(m) && m.kickoffAtUtcMs != null)
      .sort(poPocetku)
      .at(-1) ?? null
  );
}

/** Sljedeća utakmica seniora, uključujući onu u tijeku; otkazane i odgođene se preskaču. */
export function sljedecaSeniora(matches: Match[], nowMs: number): Match | null {
  return (
    matches.filter((m) => jeSeniorska(m) && !isCalledOff(m) && dolazi(m, nowMs)).sort(poPocetku)[0] ?? null
  );
}

function danKljuc(ms: number, plusDana = 0): string {
  const d = zagrebDate(ms);

  return zagrebDayKey(Date.UTC(d.year, d.month - 1, d.day + plusDana, 12));
}

/** "danas" ili "sutra" po zagrebačkom kalendaru, inače `null`. */
export function danUtakmice(kickoffMs: number, nowMs: number): "danas" | "sutra" | null {
  const dan = zagrebDayKey(kickoffMs);

  if (dan === danKljuc(nowMs)) return "danas";
  if (dan === danKljuc(nowMs, 1)) return "sutra";

  return null;
}

export type StanjeHeroja =
  | { vrsta: "uzivo"; utakmica: Match }
  | { vrsta: "sljedeca"; utakmica: Match; dan: "danas" | "sutra" | null; uz: Match | null }
  | { vrsta: "zadnja"; utakmica: Match; uz: Match | null }
  | { vrsta: "prazno" };

/**
 * Glavna utakmica heroja:
 * - u tijeku (HNS javlja "RUNNING") → uživo;
 * - od dana prije do kraja → najava ("Danas"/"Sutra");
 * - do 3 dana nakon kraja → rezultat;
 * - inače veća je utakmica bliža u vremenu, druga ide uz nju;
 * - bez ijedne → prazno.
 */
export function stanjeHeroja({
  zadnja,
  sljedeca,
  nowMs,
}: {
  zadnja: Match | null;
  sljedeca: Match | null;
  nowMs: number;
}): StanjeHeroja {
  const kSljedece = sljedeca?.kickoffAtUtcMs ?? null;
  const kZadnje = zadnja?.kickoffAtUtcMs ?? null;

  if (sljedeca && sljedeca.liveStatus === "RUNNING") return { vrsta: "uzivo", utakmica: sljedeca };

  if (sljedeca && kSljedece != null) {
    const dan = danUtakmice(kSljedece, nowMs) ?? (kSljedece <= nowMs ? "danas" : null);

    if (dan) return { vrsta: "sljedeca", utakmica: sljedeca, dan, uz: zadnja };
  }

  if (zadnja && kZadnje != null && nowMs - (kZadnje + KRAJ_MS) <= REZULTAT_MS) {
    return { vrsta: "zadnja", utakmica: zadnja, uz: sljedeca };
  }

  if (sljedeca && kSljedece != null && zadnja && kZadnje != null) {
    return kSljedece - nowMs < nowMs - kZadnje
      ? { vrsta: "sljedeca", utakmica: sljedeca, dan: null, uz: zadnja }
      : { vrsta: "zadnja", utakmica: zadnja, uz: sljedeca };
  }

  if (sljedeca) return { vrsta: "sljedeca", utakmica: sljedeca, dan: null, uz: null };
  if (zadnja) return { vrsta: "zadnja", utakmica: zadnja, uz: null };

  return { vrsta: "prazno" };
}

export interface Raspored {
  vrsta: "raspored" | "rezultati";
  utakmice: Match[];
}

/**
 * Utakmice svih momčadi: neodigrane u sljedećih 7 dana; ako ih nema,
 * odigrane u zadnjih 7 dana; ako ni njih, 5 najbližih neodigranih; inače `null`.
 */
export function odaberiRaspored(matches: Match[], nowMs: number): Raspored | null {
  const dolazece = matches.filter((m) => dolazi(m, nowMs)).sort(poPocetku);
  const tjedan = dolazece.filter((m) => (m.kickoffAtUtcMs ?? 0) <= nowMs + RASPORED_MS);

  if (tjedan.length > 0) return { vrsta: "raspored", utakmice: tjedan };

  const odigrane = matches
    .filter(
      (m) =>
        isFinished(m) &&
        m.kickoffAtUtcMs != null &&
        m.kickoffAtUtcMs <= nowMs &&
        m.kickoffAtUtcMs >= nowMs - RASPORED_MS,
    )
    .sort(poPocetku);

  if (odigrane.length > 0) return { vrsta: "rezultati", utakmice: odigrane };
  if (dolazece.length > 0) return { vrsta: "raspored", utakmice: dolazece.slice(0, RASPORED_REZERVA) };

  return null;
}
