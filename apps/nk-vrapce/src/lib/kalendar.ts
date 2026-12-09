import type { Match } from "@/types/hns";
import {
  competitionLabel,
  formatRound,
  imaSatnicu,
  shortTeamName,
  zagrebDate,
} from "./format";
import { kategorijaZaSlug, type Kategorija } from "./raspored";
import { apsolutniUrl } from "./seo";
import { adresaIgralista, putanjaUtakmice } from "./utakmica";

/**
 * iCalendar (RFC 5545) za utakmice: jednokratni `.ics` jedne utakmice
 * ("Dodaj u kalendar") i feed za pretplatu po kategoriji. UID ovisi samo o
 * HNS id-ju, pa pomaknuta utakmica ažurira postojeći događaj.
 */

const TRAJANJE_MS = 105 * 60 * 1000;

/** RFC 5545: zarez, točka-zarez, kosa crta i novi red u tekstu se escapeaju. */
function tekst(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

const enkoder = new TextEncoder();

/** Redak dulji od 75 okteta lomi se na nastavke koji počinju razmakom, bez rezanja UTF-8 znaka. */
function presavij(redak: string): string {
  const dijelovi: string[] = [];
  let trenutni = "";
  let okteti = 0;

  for (const znak of redak) {
    const n = enkoder.encode(znak).length;
    const granica = dijelovi.length === 0 ? 75 : 74;

    if (okteti + n > granica) {
      dijelovi.push(trenutni);
      trenutni = "";
      okteti = 0;
    }
    trenutni += znak;
    okteti += n;
  }
  dijelovi.push(trenutni);

  return dijelovi.join("\r\n ");
}

function utc(ms: number): string {
  return new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function datum(ms: number, dana = 0): string {
  const d = zagrebDate(ms);
  const dan = new Date(Date.UTC(d.year, d.month - 1, d.day + dana));

  return dan.toISOString().slice(0, 10).replace(/-/g, "");
}

/**
 * HNS ne javlja kad se utakmica promijenila, pa je svaka generacija feeda nova
 * revizija: SEQUENCE su minute od 2025., uvijek rastu i stanu u 32 bita.
 * Kalendari koji traže veći SEQUENCE tako prihvaćaju pomak termina.
 */
const POCETAK_REVIZIJA = Date.UTC(2025, 0, 1);

function revizija(sada: number): number {
  return Math.max(0, Math.floor((sada - POCETAK_REVIZIJA) / 60_000));
}

export function uidUtakmice(match: Match, baseUrl: string): string {
  return `utakmica-${match.id}@${new URL(baseUrl).hostname}`;
}

interface Opcije {
  baseUrl: string;
  klub: string;
  sada: number;
}

/** VEVENT utakmice; `null` kad utakmica nema id ili termin. Bez satnice događaj traje cijeli dan. */
function dogadaj(match: Match, { baseUrl, sada }: Opcije): string[] | null {
  const ms = match.kickoffAtUtcMs;

  if (match.id == null || ms == null) return null;

  const base = apsolutniUrl(baseUrl, "");
  const domacin = match.homeTeam
    ? shortTeamName(match.homeTeam.name)
    : "Domaćin";
  const gost = match.awayTeam ? shortTeamName(match.awayTeam.name) : "Gost";
  const label = competitionLabel(match.competition?.name ?? "");
  const f = match.facility;
  const mjesto = f
    ? [f.name, adresaIgralista(f)].filter(Boolean).join(", ")
    : null;
  const opis = [label.competition, formatRound(match.round)]
    .filter(Boolean)
    .join(", ");
  const otkazano = match.liveStatus === "CANCELED";

  return [
    "BEGIN:VEVENT",
    `UID:${uidUtakmice(match, base)}`,
    `DTSTAMP:${utc(sada)}`,
    `LAST-MODIFIED:${utc(sada)}`,
    `SEQUENCE:${revizija(sada)}`,
    ...(imaSatnicu(ms)
      ? [`DTSTART:${utc(ms)}`, `DTEND:${utc(ms + TRAJANJE_MS)}`]
      : [
          `DTSTART;VALUE=DATE:${datum(ms)}`,
          `DTEND;VALUE=DATE:${datum(ms, 1)}`,
        ]),
    `SUMMARY:${tekst(`${domacin} - ${gost} (${label.category})`)}`,
    ...(opis ? [`DESCRIPTION:${tekst(opis)}`] : []),
    ...(mjesto ? [`LOCATION:${tekst(mjesto)}`] : []),
    ...(f?.latitude != null && f.longitude != null
      ? [`GEO:${f.latitude};${f.longitude}`]
      : []),
    ...(match.allowDetail !== false
      ? [`URL:${base}${putanjaUtakmice(match)}`]
      : []),
    `STATUS:${otkazano ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
  ];
}

function kalendar(klub: string, zaglavlje: string[], dogadaji: string[]): string {
  const redovi = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${tekst(klub)}//Utakmice//HR`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...zaglavlje,
    ...dogadaji,
    "END:VCALENDAR",
  ];

  return `${redovi.map(presavij).join("\r\n")}\r\n`;
}

/** `null` kad utakmica nema id ili termin. */
export function icsUtakmice(match: Match, opcije: Opcije): string | null {
  const vevent = dogadaj(match, opcije);

  return vevent && kalendar(opcije.klub, [], vevent);
}

/**
 * Feed za pretplatu: sve utakmice s terminom. Pretplaćeni kalendar ga
 * periodički ponovno čita, a stabilan UID pomaknutu utakmicu ažurira.
 */
export function icsKalendara(
  utakmice: Match[],
  { naziv, ...opcije }: Opcije & { naziv: string },
): string {
  return kalendar(
    opcije.klub,
    [
      `NAME:${tekst(naziv)}`,
      `X-WR-CALNAME:${tekst(naziv)}`,
      // Vremena su u UTC-u; zona je samo naputak kalendarima koji je prikazuju.
      "X-WR-TIMEZONE:Europe/Zagreb",
      // Feed se gradi najviše jednom dnevno (ADR 0003), ali revalidacija ga može obnoviti i ranije.
      "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
      "X-PUBLISHED-TTL:PT6H",
    ],
    utakmice.flatMap((m) => dogadaj(m, opcije) ?? []),
  );
}

/** Feed svih kategorija; nijedan uzrast nema taj slug. */
const SVE_KATEGORIJE = "vrapce";

/** "kadeti.ics", "vrapce.ics" */
export function imeKalendara(kategorija: Kategorija | null): string {
  return `${kategorija?.slug ?? SVE_KATEGORIJE}.ics`;
}

export function putanjaKalendara(kategorija: Kategorija | null): string {
  return `/kalendar/${imeKalendara(kategorija)}`;
}

/** Datoteka iz URL-a feeda: `{ kategorija: null }` za sve kategorije, `null` kad feed ne postoji. */
export function datotekaKalendara(datoteka: string): { kategorija: Kategorija | null } | null {
  const slug = /^(.+)\.ics$/.exec(datoteka)?.[1];

  if (!slug) return null;
  if (slug === SVE_KATEGORIJE) return { kategorija: null };

  const kategorija = kategorijaZaSlug(slug);

  return kategorija ? { kategorija } : null;
}

/** Poveznice za pretplatu: `webcal://` otvara kalendar na mobitelu, Google ga dodaje po URL-u feeda. */
export interface PoveznicePretplate {
  /** Sam feed, za ručno dodavanje i kopiranje. */
  https: string;
  webcal: string;
  google: string;
}

export function pretplataNaKalendar(kategorija: Kategorija | null, baseUrl: string): PoveznicePretplate {
  const https = apsolutniUrl(baseUrl, putanjaKalendara(kategorija));
  const webcal = https.replace(/^https?:/, "webcal:");

  return {
    https,
    webcal,
    google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`,
  };
}
