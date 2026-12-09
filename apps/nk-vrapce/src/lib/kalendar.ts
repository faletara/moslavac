import type { Match } from "@/types/hns";
import {
  competitionLabel,
  formatRound,
  imaSatnicu,
  shortTeamName,
  zagrebDate,
} from "./format";
import { adresaIgralista, putanjaUtakmice } from "./utakmica";

/**
 * Jednokratni `.ics` za jednu utakmicu ("Dodaj u kalendar"). UID ovisi samo
 * o HNS id-ju, pa ponovni uvoz pomaknute utakmice ažurira postojeći događaj.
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

export function uidUtakmice(match: Match, baseUrl: string): string {
  return `utakmica-${match.id}@${new URL(baseUrl).hostname}`;
}

/** `null` kad utakmica nema id ili termin. Bez satnice događaj traje cijeli dan. */
export function icsUtakmice(
  match: Match,
  { baseUrl, klub, sada }: { baseUrl: string; klub: string; sada: number },
): string | null {
  const ms = match.kickoffAtUtcMs;

  if (match.id == null || ms == null) return null;

  const base = baseUrl.replace(/\/+$/, "");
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

  const redovi = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${tekst(klub)}//Utakmice//HR`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uidUtakmice(match, base)}`,
    `DTSTAMP:${utc(sada)}`,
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
    `URL:${base}${putanjaUtakmice(match)}`,
    `STATUS:${otkazano ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${redovi.map(presavij).join("\r\n")}\r\n`;
}
