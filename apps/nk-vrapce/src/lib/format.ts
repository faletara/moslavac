/**
 * Prikaz podataka na hrvatskom: datumi u zagrebačkom vremenu, kratka imena
 * klubova i natjecanja iz HNS-ovih punih naziva.
 */

const TIME_ZONE = "Europe/Zagreb";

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
    .replace(/^(?:(?:[GH]?S?NK|H?NŠK|NŠ|ŠNM?|ONK)\s+)+/u, "")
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
  /** "Limači", "Seniori" */
  uzrast: string;
  /** "2017", kad liga nosi godište */
  godiste: string | null;
}

function titleCaseWord(word: string): string {
  if (word === "KUP") return "Kup";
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
  const godiste = name.match(/(?<![/\d])(20\d{2})\s*$/)?.[1];

  let rest = name.replace(/\s+(?:20)?\d{2}\.?\/(?:20)?\d{2}\.?.*$/u, "");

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
    return { category: "Seniori", competition: rest, isSenior: true, uzrast: "Seniori", godiste: null };
  }

  return {
    category: godiste ? `${uzrast.naziv} ${godiste}.` : uzrast.naziv,
    competition: rest,
    isSenior: false,
    uzrast: uzrast.naziv,
    godiste: godiste ?? null,
  };
}

/** HNS kolo "13" → "13. kolo"; kup "1/8F" → "1/8 finala", "PF" → "Polufinale", "F" → "Finale". */
export function formatRound(round: string | null): string | null {
  const r = round?.trim();
  if (!r) return null;
  if (/^\d+$/.test(r)) return `${r}. kolo`;

  const dio = r.match(/^(\d+\/\d+)\s*F$/iu);
  if (dio) return `${dio[1]} finala`;
  if (/^(PF|SF)$/iu.test(r)) return "Polufinale";
  if (/^F$/iu.test(r)) return "Finale";

  return r;
}

/** "7. 12. 2026." */
export function formatDatum(ms: number): string {
  const d = zagrebDate(ms);

  return `${d.day}. ${d.month}. ${d.year}.`;
}

/** Ishod iz našeg kuta: slovo na pločici i riječ za čitač ekrana. */
export const ISHOD = {
  W: { slovo: "P", rijec: "pobjeda" },
  D: { slovo: "N", rijec: "neriješeno" },
  L: { slovo: "I", rijec: "poraz" },
} as const;

/**
 * Dodatak rezultatu kad utakmicu nije odlučilo 90 minuta: "jd. 4:5" nakon
 * jedanaesteraca (domaćin prvi, kao i rezultat), "pr." nakon produžetaka.
 */
export function dodatakRezultata(score: {
  home: { extra: number | null; penalties: number | null };
  away: { extra: number | null; penalties: number | null };
}): string | null {
  const { home, away } = score;

  if (home.penalties != null && away.penalties != null) return `jd. ${home.penalties}:${away.penalties}`;
  if (home.extra != null && away.extra != null) return "pr.";

  return null;
}

/** "Sub 5. 12." (bez zareza, za ploču polazaka) */
export function formatDanKratko(ms: number): string {
  return formatMatchDay(ms).replace(",", "");
}

/** HNS za utakmicu bez satnice upiše ponoć po zagrebačkom vremenu. */
export function imaSatnicu(ms: number): boolean {
  const d = zagrebDate(ms);

  return d.hour !== 0 || d.minute !== 0;
}

/** Vlastita imena koja u naslovu iz verzala ostaju s velikim početnim slovom. */
const VLASTITA = /^(vrap|zapreš|zagreb|hajduk|samobor|medulin|split|lunatics|nk$|hns$|znl$)/iu;

/**
 * Naslov vijesti iz CMS-a za prikaz: razmaknuta slova ("L U D I L O   U")
 * se skupe, a naslov u verzalu postane rečenica, uz vlastita imena.
 */
export function naslovVijesti(naslov: string): string {
  let tekst = naslov.trim();

  if (/^(\S ){3,}/u.test(tekst)) {
    tekst = tekst
      .split(/\s{2,}/u)
      .map((rijec) => rijec.replace(/ /g, ""))
      .join(" ");
  }

  if (tekst !== tekst.toLocaleUpperCase("hr") || !/\p{L}{3}/u.test(tekst)) return tekst;

  return tekst
    .toLocaleLowerCase("hr")
    .split(" ")
    .map((rijec, i) => {
      if (/^(nk|hns|znl)$/u.test(rijec)) return rijec.toLocaleUpperCase("hr");
      if (i === 0 || VLASTITA.test(rijec)) return rijec.charAt(0).toLocaleUpperCase("hr") + rijec.slice(1);

      return rijec;
    })
    .join(" ");
}
