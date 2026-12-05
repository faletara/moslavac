/**
 * Prikaz podataka na hrvatskom: datumi u zagrebačkom vremenu, kratka imena
 * klubova i natjecanja iz HNS-ovih punih naziva.
 */

const TIME_ZONE = "Europe/Zagreb";

const MJESECI_GENITIV = [
  "siječnja",
  "veljače",
  "ožujka",
  "travnja",
  "svibnja",
  "lipnja",
  "srpnja",
  "kolovoza",
  "rujna",
  "listopada",
  "studenoga",
  "prosinca",
];

const DANI_KRATKO = ["Ned", "Pon", "Uto", "Sri", "Čet", "Pet", "Sub"];

const zagrebParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface ZagrebDate {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
}

export function zagrebDate(ms: number): ZagrebDate {
  const parts = Object.fromEntries(
    zagrebParts.formatToParts(new Date(ms)).map((p) => [p.type, p.value]),
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    weekday: WEEKDAY_INDEX[parts.weekday] ?? 0,
  };
}

/** "2026-12-05" u zagrebačkom vremenu, za usporedbu kalendarskih dana. */
export function zagrebDayKey(ms: number): string {
  const d = zagrebDate(ms);

  return dayKey(d.year, d.month, d.day);
}

function dayKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Petak, subota i nedjelja tekućeg tjedna (pon–ned), kao ključevi dana. */
export function weekendDayKeys(nowMs: number): string[] {
  const today = zagrebDate(nowMs);
  const offsetToFriday = today.weekday === 0 ? -2 : 5 - today.weekday;
  const friday = Date.UTC(today.year, today.month - 1, today.day + offsetToFriday);

  return [0, 1, 2].map((plus) => {
    const d = new Date(friday + plus * 86_400_000);

    return dayKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  });
}

/** "5. studenoga 2026." */
export function formatNewsDate(iso: string): string {
  const d = zagrebDate(Date.parse(iso));

  return `${d.day}. ${MJESECI_GENITIV[d.month - 1]} ${d.year}.`;
}

/** "Sub, 28. 11." */
export function formatMatchDay(ms: number): string {
  const d = zagrebDate(ms);

  return `${DANI_KRATKO[d.weekday]}, ${d.day}. ${d.month}.`;
}

/** "12:00", "9:00" */
export function formatKickoff(ms: number): string {
  const d = zagrebDate(ms);

  return `${d.hour}:${String(d.minute).padStart(2, "0")}`;
}

/** "NK Lokomotiva (Z)" → "Lokomotiva", "HNK Segesta" → "Segesta". */
export function shortTeamName(name: string): string {
  return name
    .replace(/^(?:[GH]?NK|NŠ|ŠN|SNK|ONK)\s+/u, "")
    .replace(/\s*\([A-ZČĆŠĐŽ]{1,3}\)$/u, "")
    .trim();
}

/** Uzrasti od najdužeg naziva, da "MLAĐI PIONIRI" pobijedi "PIONIRI". */
const UZRASTI: { kljuc: string; naziv: string }[] = [
  { kljuc: "MLAĐI PIONIRI", naziv: "Mlađi pioniri" },
  { kljuc: "PIONIRI", naziv: "Pioniri" },
  { kljuc: "JUNIORI", naziv: "Juniori" },
  { kljuc: "KADETI", naziv: "Kadeti" },
  { kljuc: "LIMAČI", naziv: "Limači" },
  { kljuc: "ZAGIĆI", naziv: "Zagići" },
];

export interface CompetitionLabel {
  /** "Seniori", "Kadeti", "Limači 2017." */
  category: string;
  /** "Treća NL Centar", "2. B2 ZNL" */
  competition: string;
  isSenior: boolean;
}

function titleCaseWord(word: string): string {
  if (word.length <= 3 || word !== word.toUpperCase()) return word;

  return word.charAt(0) + word.slice(1).toLowerCase();
}

/**
 * HNS-ov naziv natjecanja nosi uzrast, sezonu i godište
 * (`2."B2" ZNL  LIMAČI 26/27 - 2017`). Uzrast i godište idu u kategoriju,
 * sezona otpada, a ostatak je naziv lige. Natjecanje bez uzrasta je seniorsko.
 */
export function competitionLabel(name: string): CompetitionLabel {
  const upper = name.toUpperCase();
  const uzrast = UZRASTI.find((u) => upper.includes(u.kljuc));
  const godiste = name.match(/(20\d{2})\s*$/)?.[1];

  let rest = name.replace(/\s+\d{2}\.?\/\d{2}\.?.*$/u, "");

  if (uzrast) {
    rest = rest.replace(new RegExp(uzrast.kljuc, "iu"), " ");
  }

  rest = rest
    .replace(/"/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[\s-]+$/u, "")
    .trim()
    .split(" ")
    .map(titleCaseWord)
    .join(" ");

  if (!uzrast) {
    return { category: "Seniori", competition: rest, isSenior: true };
  }

  return {
    category: godiste ? `${uzrast.naziv} ${godiste}.` : uzrast.naziv,
    competition: rest,
    isSenior: false,
  };
}

/** HNS kolo "13" → "13. kolo"; kup ("1/8F") ostaje kako jest. */
export function formatRound(round: string | null): string | null {
  if (!round) return null;

  return /^\d+$/.test(round) ? `${round}. kolo` : round;
}

/** 1 artikl, 2–4 artikla, 5+ artikala (11–14 artikala). */
export function artikliLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return `${count} artikl`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} artikla`;
  }

  return `${count} artikala`;
}
