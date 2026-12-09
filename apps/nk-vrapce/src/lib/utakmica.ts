import { slugify } from "@/lib/helpers/slug";
import { getCometImageUrl } from "@/lib/hns/imageUrl";
import { isCalledOff, isFinished, isLive } from "@/lib/hns/matchStatus";
import type { Match, MatchEvent } from "@/types/hns";
import type { BreadcrumbListJsonLd, PostalAddressJsonLd, SportsEventJsonLd, SportsTeamJsonLd } from "@/types/jsonld";
import { competitionLabel, formatDatum, shortTeamName, zagrebDayKey } from "./format";

/**
 * Model stranice utakmice: čiste odluke iz domain tipova, bez dohvaćanja.
 * Stranica ih samo ispisuje.
 */

/** `vrapce-tresnjevka-2026-12-06-114648775`: kratka imena, zagrebački datum, HNS id na kraju. */
export function slugUtakmice(match: Match): string {
  const domacin = match.homeTeam ? slugify(shortTeamName(match.homeTeam.name)) : "";
  const gost = match.awayTeam ? slugify(shortTeamName(match.awayTeam.name)) : "";
  const datum = match.kickoffAtUtcMs != null ? zagrebDayKey(match.kickoffAtUtcMs) : "";

  return [domacin || "domacin", gost || "gost", datum, match.id].filter(Boolean).join("-");
}

export function putanjaUtakmice(match: Match): string {
  return `/utakmice/${slugUtakmice(match)}`;
}

/** HNS id utakmice iz zadnjeg dijela sluga; `null` kad slug ne završava pozitivnim brojem. */
export function idIzSluga(slug: string): number | null {
  const zadnji = slug.split("-").at(-1) ?? "";

  if (!/^\d+$/.test(zadnji)) return null;

  const id = Number(zadnji);

  return id > 0 ? id : null;
}

export type OdlukaSluga = { vrsta: "prikazi" } | { vrsta: "preusmjeri"; putanja: string } | { vrsta: "nema" };

/** Što ruta radi sa slugom kad zna utakmicu iz njegovog ida: prikaz, 308 na kanonski ili 404. */
export function odlukaSluga(slug: string, match: Match | null): OdlukaSluga {
  if (!match || match.allowDetail === false) return { vrsta: "nema" };

  const kanonski = slugUtakmice(match);

  return slug === kanonski ? { vrsta: "prikazi" } : { vrsta: "preusmjeri", putanja: putanjaUtakmice(match) };
}

export type StanjeUtakmice = "najava" | "uzivo" | "pregled" | "otkazana";

export function stanjeUtakmice(match: Match): StanjeUtakmice {
  if (isCalledOff(match)) return "otkazana";
  if (isLive(match)) return "uzivo";
  if (isFinished(match)) return "pregled";

  return "najava";
}

function kategorija(match: Match): string | null {
  return match.competition ? competitionLabel(match.competition.name).category : null;
}

/**
 * Prethodna i sljedeća utakmica iste kategorije (liga i kup zajedno) po
 * početku. Utakmice bez stranice (HNS je uskraćuje) se preskaču.
 */
export function susjedneUtakmice(
  sezona: Match[],
  match: Match,
): { prethodna: Match | null; sljedeca: Match | null } {
  const nasa = kategorija(match);
  const niz = sezona
    .filter((m) => m.allowDetail !== false && m.kickoffAtUtcMs != null && kategorija(m) === nasa)
    .sort((a, b) => (a.kickoffAtUtcMs ?? 0) - (b.kickoffAtUtcMs ?? 0));
  const i = niz.findIndex((m) => m.id === match.id);

  if (i < 0) return { prethodna: null, sljedeca: null };

  return { prethodna: niz[i - 1] ?? null, sljedeca: niz[i + 1] ?? null };
}

function nazivUtakmice(match: Match): string {
  return `${match.homeTeam?.name ?? "Domaćin"} - ${match.awayTeam?.name ?? "Gost"}`;
}

/** Nogometna utakmica s poluvremenom traje oko 105 minuta. */
const TRAJANJE_MS = 105 * 60 * 1000;

const STATUS_DOGADAJA = {
  CANCELED: "https://schema.org/EventCancelled",
  POSTPONED: "https://schema.org/EventPostponed",
} as const;

/** `SportsEvent` utakmice; bez satnice ga nema, jer Google traži početak. */
export function sportsEventJsonLd(
  match: Match,
  { baseUrl, klub }: { baseUrl: string; klub: string },
): SportsEventJsonLd | null {
  if (match.kickoffAtUtcMs == null) return null;

  const base = baseUrl.replace(/\/+$/, "");
  const domacin: SportsTeamJsonLd = { "@type": "SportsTeam", name: match.homeTeam?.name ?? "Domaćin" };
  const gost: SportsTeamJsonLd = { "@type": "SportsTeam", name: match.awayTeam?.name ?? "Gost" };
  const natjecanje = match.competition?.name.trim() || null;
  const status = match.liveStatus === "CANCELED" || match.liveStatus === "POSTPONED" ? match.liveStatus : null;

  const jsonLd: SportsEventJsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: nazivUtakmice(match),
    url: `${base}${putanjaUtakmice(match)}`,
    sport: "Football",
    description: [natjecanje, formatDatum(match.kickoffAtUtcMs)].filter(Boolean).join(", "),
    startDate: new Date(match.kickoffAtUtcMs).toISOString(),
    endDate: new Date(match.kickoffAtUtcMs + TRAJANJE_MS).toISOString(),
    eventStatus: status ? STATUS_DOGADAJA[status] : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    homeTeam: domacin,
    awayTeam: gost,
    performer: [domacin, gost],
    organizer: { "@type": "SportsOrganization", name: klub, url: base },
  };

  const grb = match.homeTeam?.picture ?? match.awayTeam?.picture;

  if (grb) jsonLd.image = [`${base}${getCometImageUrl(grb)}`];

  const igraliste = match.facility;

  if (igraliste?.name) {
    const address: PostalAddressJsonLd = { "@type": "PostalAddress", addressCountry: "HR" };

    if (igraliste.address) address.streetAddress = igraliste.address;
    if (igraliste.place) address.addressLocality = igraliste.place;
    jsonLd.location = { "@type": "Place", name: igraliste.name, address };
  }

  if (natjecanje) jsonLd.superEvent = { "@type": "SportsEvent", name: natjecanje };

  const { home, away } = match.score;

  if ((isFinished(match) || isLive(match)) && home.current != null && away.current != null) {
    jsonLd.homeScore = { "@type": "QuantitativeValue", value: home.current };
    jsonLd.awayScore = { "@type": "QuantitativeValue", value: away.current };
  }

  return jsonLd;
}

export function breadcrumbJsonLd(match: Match, baseUrl: string): BreadcrumbListJsonLd {
  const base = baseUrl.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Početna", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: "Utakmice", item: `${base}/utakmice` },
      { "@type": "ListItem", position: 3, name: nazivUtakmice(match), item: `${base}${putanjaUtakmice(match)}` },
    ],
  };
}

export interface FazaTijeka {
  /** Naziv faze iz HNS-a ("1. poluvrijeme"); `null` kad događaj nema fazu. */
  faza: string | null;
  dogadaji: MatchEvent[];
}

/** Tijek utakmice kronološki, podijeljen na faze kojima se redom pojavljuju. */
export function tijekPoFazama(dogadaji: MatchEvent[]): FazaTijeka[] {
  const redom = [...dogadaji].sort(
    (a, b) =>
      (a.minute ?? 0) - (b.minute ?? 0) ||
      (a.stoppageTime ?? 0) - (b.stoppageTime ?? 0) ||
      (a.orderNumber ?? 0) - (b.orderNumber ?? 0),
  );
  const faze: FazaTijeka[] = [];

  for (const d of redom) {
    const faza = d.phase?.name ?? null;
    const zadnja = faze.at(-1);

    if (zadnja && zadnja.faza === faza) zadnja.dogadaji.push(d);
    else faze.push({ faza, dogadaji: [d] });
  }

  return faze;
}

export type TabUtakmice = "najava" | "tijek" | "postave" | "tablica" | "pregled";

const ZADANI_TAB: Record<StanjeUtakmice, TabUtakmice> = {
  najava: "najava",
  otkazana: "najava",
  uzivo: "tijek",
  pregled: "pregled",
};

export interface TaboviUtakmice {
  /** Redom kojim se prikazuju; tab postoji samo kad ima podataka. */
  tabovi: TabUtakmice[];
  zadani: TabUtakmice;
  /** S jednim tabom nema trake s tabovima. */
  traka: boolean;
}

/**
 * Tabovi stranice utakmice. Tijek uživo postoji i prije prvog događaja ako
 * HNS za tu utakmicu prati događaje, jer stižu tijekom utakmice.
 */
export function taboviUtakmice(p: {
  stanje: StanjeUtakmice;
  imaDogadaje: boolean;
  pratiDogadaje: boolean;
  imaPostave: boolean;
  imaTablicu: boolean;
}): TaboviUtakmice {
  const prije = p.stanje === "najava" || p.stanje === "otkazana";
  const tabovi = (
    [
      ["najava", prije],
      ["tijek", p.imaDogadaje || (p.stanje === "uzivo" && p.pratiDogadaje)],
      ["postave", p.imaPostave],
      ["tablica", p.imaTablicu],
      ["pregled", !prije],
    ] as const
  ).flatMap(([tab, ima]) => (ima ? [tab] : []));
  const zeljeni = ZADANI_TAB[p.stanje];

  return { tabovi, zadani: tabovi.includes(zeljeni) ? zeljeni : tabovi[0], traka: tabovi.length > 1 };
}
