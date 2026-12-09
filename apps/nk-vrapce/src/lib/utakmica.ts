import { hnsAddressParts } from "@/lib/helpers/address";
import { slugify } from "@/lib/helpers/slug";
import { getCometImageUrl } from "@/lib/hns/imageUrl";
import { calledOffLabel, isCalledOff, isFinished, isLive, liveMinute } from "@/lib/hns/matchStatus";
import type {
  Facility,
  HeadToHead,
  HeadToHeadSummary,
  LineupPlayer,
  LiveMatch,
  Match,
  MatchEvent,
  MatchSide,
  TeamLineup,
} from "@/types/hns";
import type { BreadcrumbListJsonLd, SportsEventJsonLd, SportsTeamJsonLd } from "@/types/jsonld";
import { competitionLabel, formatDatum, imaSatnicu, shortTeamName, zagrebDayKey } from "./format";
import { odlukaSluga, type OdlukaSluga } from "./kanonski";
import { punNaziv } from "./natjecanje";
import { apsolutniUrl, mrvice } from "./seo";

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

/** Što ruta radi sa slugom: utakmicu koju HNS uskraćuje nema (404), inače kanonski prikaz ili 308. */
export function odlukaSlugaUtakmice(slug: string, match: Match | null): OdlukaSluga {
  return odlukaSluga(slug, match?.allowDetail === false ? null : match, putanjaUtakmice);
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
export function susjedneUtakmice(sezona: Match[], match: Match): { prethodna: Match | null; sljedeca: Match | null } {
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

/** Očišćen naziv natjecanja utakmice ("Prva NL Centar, Juniori"); `null` bez natjecanja. */
export function natjecanjeUtakmice(match: Match): string | null {
  return match.competition?.name.trim() ? punNaziv(match.competition) : null;
}

/**
 * Naslov stranice utakmice, jedinstven kroz kategorije i sezone: rezultat
 * odigrane, kategorija izvan seniora i datum ("Vrapče - Dragovoljac, limači
 * 2017., 13. 3. 2027.").
 */
export function naslovUtakmice(m: Match): string {
  const domacin = m.homeTeam ? shortTeamName(m.homeTeam.name) : "Domaćin";
  const gost = m.awayTeam ? shortTeamName(m.awayTeam.name) : "Gost";
  const { home, away } = m.score;
  const par =
    isFinished(m) && home.current != null && away.current != null
      ? `${domacin} ${home.current}:${away.current} ${gost}`
      : `${domacin} - ${gost}`;
  const oznaka = m.competition ? competitionLabel(m.competition.name) : null;
  const kategorija = oznaka && !oznaka.isSenior ? oznaka.category.toLocaleLowerCase("hr") : null;
  const datum = m.kickoffAtUtcMs != null ? formatDatum(m.kickoffAtUtcMs) : null;

  return [par, kategorija, datum].filter(Boolean).join(", ");
}

/** Meta opis: očišćen naziv natjecanja, datum i igralište. */
export function opisUtakmice(m: Match): string {
  return [natjecanjeUtakmice(m), m.kickoffAtUtcMs != null ? formatDatum(m.kickoffAtUtcMs) : null, m.facility?.name]
    .filter(Boolean)
    .join(", ");
}

/**
 * Indeksira se utakmica aktivne sezone; ostale ostaju dostupne (H2H, stari
 * linkovi) kao `noindex, follow`, isto pravilo kao za natjecanja. Sezona se
 * uparuje po idu natjecanja, ne po nazivu.
 */
export function indeksiratiUtakmicu(m: Match, natjecanjaSezone: ReadonlySet<number>): boolean {
  return m.competition?.id != null && natjecanjaSezone.has(m.competition.id);
}

/** Nogometna utakmica s poluvremenom traje oko 105 minuta. */
const TRAJANJE_MS = 105 * 60 * 1000;

const STATUS_DOGADAJA = {
  CANCELED: "https://schema.org/EventCancelled",
  POSTPONED: "https://schema.org/EventPostponed",
} as const;

/**
 * `SportsEvent` utakmice; bez termina ga nema, jer Google traži početak. Bez
 * satnice (HNS piše ponoć) početak je samo datum i nema kraja, kao u ICS-u.
 */
export function sportsEventJsonLd(
  match: Match,
  { baseUrl, klub }: { baseUrl: string; klub: string },
): SportsEventJsonLd | null {
  const ms = match.kickoffAtUtcMs;

  if (ms == null) return null;

  const domacin: SportsTeamJsonLd = {
    "@type": "SportsTeam",
    name: match.homeTeam?.name ?? "Domaćin",
  };
  const gost: SportsTeamJsonLd = {
    "@type": "SportsTeam",
    name: match.awayTeam?.name ?? "Gost",
  };
  const natjecanje = natjecanjeUtakmice(match);
  const status = match.liveStatus === "CANCELED" || match.liveStatus === "POSTPONED" ? match.liveStatus : null;
  const satnica = imaSatnicu(ms);

  const jsonLd: SportsEventJsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: nazivUtakmice(match),
    url: apsolutniUrl(baseUrl, putanjaUtakmice(match)),
    sport: "Football",
    description: [natjecanje, formatDatum(ms)].filter(Boolean).join(", "),
    startDate: satnica ? new Date(ms).toISOString() : zagrebDayKey(ms),
    ...(satnica ? { endDate: new Date(ms + TRAJANJE_MS).toISOString() } : {}),
    eventStatus: status ? STATUS_DOGADAJA[status] : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    homeTeam: domacin,
    awayTeam: gost,
    performer: [domacin, gost],
    organizer: { "@type": "SportsOrganization", name: klub, url: apsolutniUrl(baseUrl, "") },
  };

  const grb = match.homeTeam?.picture ?? match.awayTeam?.picture;

  if (grb) jsonLd.image = [apsolutniUrl(baseUrl, getCometImageUrl(grb))];

  const igraliste = match.facility;

  if (igraliste?.name) {
    jsonLd.location = {
      "@type": "Place",
      name: igraliste.name,
      address: { "@type": "PostalAddress", addressCountry: "HR", ...hnsAddressParts(igraliste.address, igraliste.place) },
    };
  }

  if (natjecanje) jsonLd.superEvent = { "@type": "SportsEvent", name: natjecanje };

  const { home, away } = match.score;

  if ((isFinished(match) || isLive(match)) && home.current != null && away.current != null) {
    jsonLd.homeScore = { "@type": "QuantitativeValue", value: home.current };
    jsonLd.awayScore = { "@type": "QuantitativeValue", value: away.current };
  }

  return jsonLd;
}

/** Početna › Utakmice › kategorija (kad ima stranicu) › utakmica. */
export function breadcrumbJsonLd(
  match: Match,
  baseUrl: string,
  kategorija: { naziv: string; putanja: string } | null = null,
): BreadcrumbListJsonLd {
  return mrvice(baseUrl, [
    { naziv: "Utakmice", putanja: "/utakmice" },
    ...(kategorija ? [kategorija] : []),
    { naziv: nazivUtakmice(match), putanja: putanjaUtakmice(match) },
  ]);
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

export type TabUtakmice = "najava" | "tijek" | "postave" | "tablica";

export interface TaboviUtakmice {
  /** Redom kojim se prikazuju; tab postoji samo kad ima podataka. */
  tabovi: TabUtakmice[];
  /** Prvi tab: Najava prije utakmice, Tijek od početka. */
  zadani: TabUtakmice;
  /** S jednim tabom nema trake s tabovima. */
  traka: boolean;
}

/**
 * Tabovi stranice utakmice. Od početka utakmice Tijek uvijek postoji, jer
 * završava zapisnikom (rezultat, suci, gledatelji), pa i utakmica bez
 * događaja ima što pokazati. Postave i tablica postoje samo s podacima.
 */
export function taboviUtakmice(p: {
  stanje: StanjeUtakmice;
  imaPostave: boolean;
  imaTablicu: boolean;
}): TaboviUtakmice {
  const prije = p.stanje === "najava" || p.stanje === "otkazana";
  const tabovi: TabUtakmice[] = [prije ? "najava" : "tijek"];

  if (p.imaPostave) tabovi.push("postave");
  if (p.imaTablicu) tabovi.push("tablica");

  return { tabovi, zadani: tabovi[0], traka: tabovi.length > 1 };
}

/** Rezultat u nekom trenutku, `[domaćin, gost]`. */
export type Rezultat = readonly [number, number];

/** Početak i kraj faze HNS bilježi kao događaj bez igrača; tijek ih ne prikazuje. */
const OKVIR_FAZE = new Set(["START", "END", "FULL_TIME"]);

export function prikazaniDogadaji(dogadaji: MatchEvent[]): MatchEvent[] {
  return dogadaji.filter(
    (d) => !(d.type.code && OKVIR_FAZE.has(d.type.code)) && Boolean(d.type.name.trim() || d.player),
  );
}

/** Strana kojoj se gol piše: autogol ide protivniku strane koja ga je zabila. */
export function stranaGola(d: MatchEvent): MatchSide | null {
  if (d.side == null) return null;
  if (d.kind === "goal") return d.side;
  if (d.kind === "own-goal") return d.side === "home" ? "away" : "home";

  return null;
}

export type StavkaTijeka =
  | { vrsta: "dogadaj"; dogadaj: MatchEvent; rezultat: Rezultat | null }
  | { vrsta: "granica"; naziv: string; rezultat: Rezultat | null };

function par(home: number | null, away: number | null): Rezultat | null {
  return home != null && away != null ? [home, away] : null;
}

/**
 * Tijek za prikaz: događaji kronološki, uz gol rezultat u tom trenutku, a
 * između poluvremena granica s međurezultatom ("Poluvrijeme 0:0"). Kad zbroj
 * golova iz događaja ne daje službeni rezultat, međurezultati se ne
 * prikazuju, jer bi bili netočni. Odigrana utakmica završava granicom "Kraj".
 */
export function stavkeTijeka(dogadaji: MatchEvent[], match: Match): StavkaTijeka[] {
  const faze = tijekPoFazama(prikazaniDogadaji(dogadaji));
  const { home, away } = match.score;
  const strane = faze.flatMap((f) => f.dogadaji).map(stranaGola);
  const konacni = par(home.current, away.current);
  const tocno =
    konacni == null ||
    (strane.filter((s) => s === "home").length === konacni[0] &&
      strane.filter((s) => s === "away").length === konacni[1]);
  const poluvrijeme = par(home.half, away.half);
  const stavke: StavkaTijeka[] = [];
  let trenutni: Rezultat = [0, 0];

  faze.forEach((faza, i) => {
    const kod = faza.dogadaji[0]?.phase?.code;

    // Bez događaja u prvom poluvremenu tijek ipak počinje poluvremenom.
    if (i === 0 && kod === "SECOND_HALF") {
      stavke.push({
        vrsta: "granica",
        naziv: "Poluvrijeme",
        rezultat: poluvrijeme ?? (tocno ? trenutni : null),
      });
    }

    for (const d of faza.dogadaji) {
      const strana = stranaGola(d);

      if (strana) trenutni = strana === "home" ? [trenutni[0] + 1, trenutni[1]] : [trenutni[0], trenutni[1] + 1];
      stavke.push({
        vrsta: "dogadaj",
        dogadaj: d,
        rezultat: strana && tocno ? trenutni : null,
      });
    }

    const sljedeca = faze[i + 1];

    if (sljedeca && kod === "FIRST_HALF") {
      stavke.push({
        vrsta: "granica",
        naziv: "Poluvrijeme",
        rezultat: poluvrijeme ?? (tocno ? trenutni : null),
      });
    } else if (sljedeca && faza.faza) {
      stavke.push({
        vrsta: "granica",
        naziv: `Kraj: ${faza.faza}`,
        rezultat: tocno ? trenutni : null,
      });
    }
  });

  if (isFinished(match) && stavke.length > 0) stavke.push({ vrsta: "granica", naziv: "Kraj", rezultat: konacni });

  return stavke;
}

/**
 * Tijek kako se prikazuje: dok utakmica traje najnoviji događaj je na vrhu,
 * inače se čita kronološki, od početka do kraja.
 */
export function stavkeTijekaZaPrikaz(dogadaji: MatchEvent[], match: Match): StavkaTijeka[] {
  const stavke = stavkeTijeka(dogadaji, match);

  return isLive(match) ? stavke.reverse() : stavke;
}

/** Utakmica sa servera s dijelom koji se mijenja uživo (ADR 0003): rezultat, status, minuta. */
export function uzivoUtakmica(match: Match, live: LiveMatch): Match {
  return {
    ...match,
    score: live.score,
    liveStatus: live.liveStatus,
    minute: live.minute,
    currentMinute: live.currentMinute,
  };
}

const REDOSLIJED_TABOVA: TabUtakmice[] = ["najava", "tijek", "postave", "tablica"];

/**
 * Tabovi nakon osvježavanja uživo. Tab se samo dodaje, nikad ne nestaje dok
 * je stranica otvorena: kad utakmica počne, Najava ostaje uz novi Tijek, pa
 * navijaču koji je čita panel ne iščezne ispod ruke.
 */
export function spojiTabove(prije: TaboviUtakmice, sad: TaboviUtakmice): TaboviUtakmice {
  const tabovi = REDOSLIJED_TABOVA.filter((t) => prije.tabovi.includes(t) || sad.tabovi.includes(t));

  return { tabovi, zadani: sad.zadani, traka: tabovi.length > 1 };
}

/**
 * Otvoreni tab nakon odgovora rute uživo. Zadani tab novog stanja primjenjuje
 * se samo na prvi odgovor nakon učitavanja (HTML iz keša renderiran je prije
 * početka) i samo dok navijač sam nije izabrao tab. Kasniji prijelaz
 * najava → uživo → pregled ne mijenja ono što navijač gleda.
 */
export function tabNakonOsvjezenja(p: {
  tab: TabUtakmice;
  zadani: TabUtakmice;
  izabran: boolean;
  prviOdgovor: boolean;
}): TabUtakmice {
  return p.prviOdgovor && !p.izabran ? p.zadani : p.tab;
}

/** Natpis stanja ispod rezultata: "Najava", "Uživo 67'", "Kraj", "Otkazano". */
export function natpisStanja(match: Match): string {
  const otkazano = calledOffLabel(match);

  if (otkazano) return otkazano;

  const stanje = stanjeUtakmice(match);

  if (stanje === "uzivo") {
    const minuta = liveMinute(match);

    return minuta ? `Uživo ${minuta}` : "Uživo";
  }

  return stanje === "pregled" ? "Kraj" : "Najava";
}

/** HNS adresa i mjesto ponavljaju dijelove (", Zagreb, Hrvatska" + "Zagreb"): svaki dio jednom. */
export function adresaIgralista(f: Facility): string {
  const dijelovi = [f.address, f.place]
    .flatMap((s) => (s ?? "").split(","))
    .map((s) => s.trim())
    .filter(Boolean);

  return [...new Map(dijelovi.map((d) => [d.toLocaleLowerCase("hr"), d])).values()].join(", ");
}

/** Google karte s uputama do igrališta: koordinate kad ih HNS ima, inače naziv i adresa. */
export function uputeDoIgralista(f: Facility): string | null {
  if (f.latitude != null && f.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${f.latitude},${f.longitude}`;
  }

  const adresa = [f.name, adresaIgralista(f)].filter(Boolean).join(", ");

  return adresa
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adresa)}`
    : null;
}

/**
 * Međusobni susreti samo iz kategorije ove utakmice (kadeti s kadetima), odigrani
 * i bez nje same, najnoviji prvi. Zbroj se računa iz tog popisa, ne iz HNS-ova,
 * pa susreti i P/N/I uvijek govore o istim utakmicama.
 */
export function medusobniIsteKategorije(matches: Match[], match: Match, ourTeamId: number): HeadToHead {
  const kategorija = competitionLabel(match.competition?.name ?? "").category;
  const susreti = matches
    .filter(
      (u) =>
        u.id !== match.id &&
        isFinished(u) &&
        u.score.home.current != null &&
        u.score.away.current != null &&
        competitionLabel(u.competition?.name ?? "").category === kategorija,
    )
    .sort((a, b) => (b.kickoffAtUtcMs ?? 0) - (a.kickoffAtUtcMs ?? 0));

  const summary: HeadToHeadSummary = { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
  const oznaceni = susreti.flatMap((u) => {
    const strana: MatchSide | null =
      u.homeTeam?.id === ourTeamId ? "home" : u.awayTeam?.id === ourTeamId ? "away" : null;
    if (!strana) return [];

    const za = strana === "home" ? u.score.home.current! : u.score.away.current!;
    const protiv = strana === "home" ? u.score.away.current! : u.score.home.current!;
    const ishod = za > protiv ? "W" : za < protiv ? "L" : "D";

    summary.played++;
    summary.goalsFor += za;
    summary.goalsAgainst += protiv;
    if (ishod === "W") summary.wins++;
    else if (ishod === "D") summary.draws++;
    else summary.losses++;

    return [{ ...u, teamSide: strana, teamResult: ishod } as Match];
  });

  return { matches: oznaceni, summary };
}

/**
 * Postava na terenu: redovi od vratara prema napadu, svaki s lijeva na desno.
 * HNS pozicije broji tim redom (0 vratar, pa linije iz `4-2-3-1`), pa red
 * nastaje iz formacije. `null` kad formacija ili pozicija nekog od prvih 11
 * nedostaje; tada stranica prikazuje popis.
 */
export function redoviFormacije(postava: TeamLineup | null): LineupPlayer[][] | null {
  const linije = (postava?.formation ?? "").split("-").map(Number);

  if (!postava?.formation || linije.some((n) => !Number.isInteger(n) || n <= 0)) return null;

  const ukupno = 1 + linije.reduce((a, b) => a + b, 0);
  const prvih = postava.players.filter((p) => p.starting);
  const poPoziciji = new Map(prvih.map((p) => [p.formationPositionId, p]));

  if (prvih.length !== ukupno || Array.from({ length: ukupno }, (_, i) => i).some((i) => !poPoziciji.has(i))) {
    return null;
  }

  let sljedeca = 1;

  return [
    [poPoziciji.get(0)!],
    ...linije.map((n) => {
      const red = Array.from({ length: n }, (_, k) => poPoziciji.get(sljedeca + k)!);
      sljedeca += n;
      return red;
    }),
  ];
}
