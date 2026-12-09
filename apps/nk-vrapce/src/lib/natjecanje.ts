import { slugify } from "@/lib/helpers/slug";
import { isFinished } from "@/lib/hns/matchStatus";
import type { Competition, CompetitionPlayerStat, Match, MatchOutcome, Team, TeamRanking } from "@/types/hns";
import type { BreadcrumbListJsonLd } from "@/types/jsonld";
import { competitionLabel } from "./format";
import { oznakaSezone, sezonaIzNaziva } from "./sezona";
import { idIzSluga, type OdlukaSluga } from "./utakmica";

/**
 * Model stranice natjecanja: čiste odluke iz domain tipova, bez dohvaćanja.
 * Stranica ih samo ispisuje.
 */

/** Naziv za prikaz: liga bez sezone i kategorija ("Prva NL Centar", "Juniori"). */
export function nazivNatjecanja(natjecanje: Competition): { naziv: string; kategorija: string; seniori: boolean } {
  const oznaka = competitionLabel(natjecanje.name);
  // kup seniora nosi uzrast u nazivu ("KUP ZNS-a - SENIORI"), a kategorija ga već kaže
  const naziv = oznaka.competition.replace(/\s*-\s*seniori$/iu, "");

  return { naziv, kategorija: oznaka.category, seniori: oznaka.isSenior };
}

/** `treca-nl-centar-114608014`, `prva-nl-centar-juniori-114975565`: bez sezone, HNS id na kraju. */
export function slugNatjecanja(natjecanje: Competition): string {
  const { naziv, kategorija, seniori } = nazivNatjecanja(natjecanje);
  const dio = slugify(seniori ? naziv : `${naziv} ${kategorija}`);

  return [dio || "natjecanje", natjecanje.id].filter((d) => d != null && d !== "").join("-");
}

export function putanjaNatjecanja(natjecanje: Competition): string {
  return `/natjecanja/${slugNatjecanja(natjecanje)}`;
}

/** Što ruta radi sa slugom kad zna natjecanje iz njegovog ida: prikaz, 308 na kanonski ili 404. */
export function odlukaSlugaNatjecanja(slug: string, natjecanje: Competition | null): OdlukaSluga {
  if (!natjecanje || natjecanje.id == null) return { vrsta: "nema" };

  return slug === slugNatjecanja(natjecanje)
    ? { vrsta: "prikazi" }
    : { vrsta: "preusmjeri", putanja: putanjaNatjecanja(natjecanje) };
}

export { idIzSluga };

/** Kup nema tablicu; HNS ga označi bez tablice ili ga zove kupom. */
export function jeKup(natjecanje: Competition): boolean {
  return natjecanje.showStandings === false || /kup/iu.test(natjecanje.name);
}

function kljucLige(natjecanje: Competition): string {
  const { naziv, kategorija } = nazivNatjecanja(natjecanje);

  return `${naziv} ${kategorija}`.toLocaleLowerCase("hr");
}

/**
 * Liga iste kategorije u prethodnoj sezoni, za tablicu završene sezone: ista
 * po nazivu, a nakon promjene ranga jedina liga te kategorije. Kad ih je više
 * (kadeti igraju dvije lige), bez pogađanja.
 */
export function prethodnoNatjecanje(sva: Competition[], natjecanje: Competition): (Competition & { id: number }) | null {
  const pocetak = sezonaIzNaziva(natjecanje.name);

  if (pocetak == null || jeKup(natjecanje)) return null;

  const lige = sva.filter(
    (c): c is Competition & { id: number } =>
      c.id != null && !jeKup(c) && sezonaIzNaziva(c.name) === pocetak - 1,
  );
  const istaPoNazivu = lige.find((c) => kljucLige(c) === kljucLige(natjecanje));

  if (istaPoNazivu) return istaPoNazivu;

  const kategorija = nazivNatjecanja(natjecanje).kategorija;
  const isteKategorije = lige.filter((c) => nazivNatjecanja(c).kategorija === kategorija);

  return isteKategorije.length === 1 ? isteKategorije[0] : null;
}

export type PrikazTablice =
  | { vrsta: "nema" }
  | { vrsta: "prazno"; sezona: string }
  | { vrsta: "tekuca"; naslov: string; sezona: string; tablica: TeamRanking[] }
  | { vrsta: "zavrsena"; naslov: string; sezona: string; tablica: TeamRanking[]; natjecanje: Competition };

function sezona(natjecanje: Competition): string {
  const pocetak = sezonaIzNaziva(natjecanje.name);

  return pocetak == null ? "" : oznakaSezone(pocetak);
}

function kolo(round: string | null): number {
  return round != null && /^\d+$/.test(round) ? Number(round) : 0;
}

/**
 * Zadnje odigrano kolo: najveće kolo naše odigrane utakmice ili najviše
 * utakmica nekog kluba (kolo u kojem smo slobodni ili odgođena utakmica).
 */
function odigranoKolo(tablica: TeamRanking[], utakmice: Match[]): number {
  const nase = utakmice.filter(isFinished).map((m) => kolo(m.round));

  return Math.max(0, ...nase, ...tablica.map((r) => r.played));
}

/** Utakmica koja se još čeka: nije odigrana ni otkazana (odgođena se čeka). */
function preostala(m: Match): boolean {
  return !isFinished(m) && m.liveStatus !== "CANCELED";
}

/**
 * Natjecanje je završeno kad nema nijedne preostale utakmice. HNS raspored
 * proljeća objavljuje tek zimi, pa u zimskoj stanci također nema preostalih;
 * zato tablica ima zadnju riječ: dok neki klub nije odigrao dvokružnu ligu
 * (2 × (klubova − 1) utakmica), kola ostaju i sezona nije završena.
 */
function zavrseno(tablica: TeamRanking[], utakmice: Match[]): boolean {
  const kola = 2 * (tablica.length - 1);

  return utakmice.length > 0 && !utakmice.some(preostala) && tablica.every((r) => r.played >= kola);
}

/**
 * Koja se tablica prikazuje i kako je označena. Nova sezona ne pokazuje
 * tablicu dok nema odigrano kolo; do tada ostaje tablica završene sezone
 * (ili prazno stanje, nikad 0-0-0).
 */
export function prikazTablice(p: {
  natjecanje: Competition;
  tablica: TeamRanking[];
  utakmice: Match[];
  prethodno: { natjecanje: Competition; tablica: TeamRanking[] } | null;
}): PrikazTablice {
  if (jeKup(p.natjecanje)) return { vrsta: "nema" };

  const n = odigranoKolo(p.tablica, p.utakmice);

  if (n > 0 && p.tablica.length > 0) {
    return zavrseno(p.tablica, p.utakmice)
      ? { vrsta: "zavrsena", naslov: "Završena sezona", sezona: sezona(p.natjecanje), tablica: p.tablica, natjecanje: p.natjecanje }
      : { vrsta: "tekuca", naslov: `Nakon ${n}. kola`, sezona: sezona(p.natjecanje), tablica: p.tablica };
  }

  if (p.prethodno && p.prethodno.tablica.some((r) => r.played > 0)) {
    return {
      vrsta: "zavrsena",
      naslov: "Završena sezona",
      sezona: sezona(p.prethodno.natjecanje),
      tablica: p.prethodno.tablica,
      natjecanje: p.prethodno.natjecanje,
    };
  }

  return { vrsta: "prazno", sezona: sezona(p.natjecanje) };
}

/** Ishod odigrane utakmice iz našeg kuta; u kupu odlučuju jedanaesterci. */
export function nasIshod(m: Match, ourTeamId: number): MatchOutcome | null {
  const doma = m.homeTeam?.id === ourTeamId;
  const { home, away } = m.score;

  if (!isFinished(m) || home.current == null || away.current == null) return null;
  if (!doma && m.awayTeam?.id !== ourTeamId) return null;

  const razlika = (home.current - away.current) * (doma ? 1 : -1);
  const penali = home.penalties != null && away.penalties != null ? (home.penalties - away.penalties) * (doma ? 1 : -1) : 0;
  const odluka = razlika || penali;

  return odluka > 0 ? "W" : odluka < 0 ? "L" : "D";
}

export interface KartoniIgraca {
  personId: number | null;
  ime: string;
  zuti: number;
  crveni: number;
}

/** Žuti i crveni kartoni naših igrača, jedan redak po igraču; crveni prvi. */
export function kartoniIgraca(zuti: CompetitionPlayerStat[], crveni: CompetitionPlayerStat[]): KartoniIgraca[] {
  const poIgracu = new Map<string, KartoniIgraca>();
  const redak = (s: CompetitionPlayerStat) => {
    const kljuc = String(s.player?.personId ?? s.player?.name ?? "");
    const postojeci = poIgracu.get(kljuc);

    if (postojeci) return postojeci;

    const novi = { personId: s.player?.personId ?? null, ime: s.player?.name ?? "", zuti: 0, crveni: 0 };

    poIgracu.set(kljuc, novi);

    return novi;
  };

  for (const s of zuti) redak(s).zuti += s.value;
  for (const s of crveni) redak(s).crveni += s.value;

  return [...poIgracu.values()]
    .filter((r) => r.zuti + r.crveni > 0)
    .sort((a, b) => b.crveni - a.crveni || b.zuti - a.zuti || a.ime.localeCompare(b.ime, "hr"));
}

export type BezStrijelaca = "bez-utakmica" | "bez-golova" | "bez-evidencije";

/** Zašto popis strijelaca ostaje prazan: prazno stanje kaže točan razlog. */
export function bezStrijelaca(utakmice: Match[], ourTeamId: number): BezStrijelaca {
  const odigrane = utakmice.filter(isFinished);

  if (odigrane.length === 0) return "bez-utakmica";

  const golovi = odigrane.reduce(
    (zbroj, m) => zbroj + ((m.homeTeam?.id === ourTeamId ? m.score.home.current : m.score.away.current) ?? 0),
    0,
  );

  return golovi > 0 ? "bez-evidencije" : "bez-golova";
}

export type SidroNatjecanja = { id: "tablica" | "utakmice" | "strijelci" | "kartoni"; naziv: string };

/** Sidra trake; natjecanje bez tablice (kup) počinje utakmicama. */
export function sidraNatjecanja({ imaTablicu }: { imaTablicu: boolean }): SidroNatjecanja[] {
  const sva: SidroNatjecanja[] = [
    { id: "tablica", naziv: "Tablica" },
    { id: "utakmice", naziv: "Utakmice" },
    { id: "strijelci", naziv: "Strijelci" },
    { id: "kartoni", naziv: "Kartoni" },
  ];

  return imaTablicu ? sva : sva.filter((s) => s.id !== "tablica");
}

/** "Treća NL Centar", "Prva NL Centar, Juniori". */
export function punNaziv(natjecanje: Competition): string {
  const { naziv, kategorija, seniori } = nazivNatjecanja(natjecanje);

  return seniori ? naziv : `${naziv}, ${kategorija}`;
}

export function breadcrumbNatjecanja(natjecanje: Competition, baseUrl: string): BreadcrumbListJsonLd {
  const base = baseUrl.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Početna", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: punNaziv(natjecanje), item: `${base}${putanjaNatjecanja(natjecanje)}` },
    ],
  };
}

/**
 * Kamo vodi klub iz tablice. Stranice protivnika dolaze kasnije (ticket
 * protivnika); dok ih nema, klub je običan tekst. Jedino mjesto za uključiti veze.
 */
export function poveznicaKluba(team: Team | null): string | null {
  void team;

  return null;
}

function brojKola(m: Match): number | null {
  return m.round != null && /^\d+$/.test(m.round) ? Number(m.round) : null;
}

/**
 * Naše utakmice natjecanja, svaka jednom: liga po kolu (zaostala utakmica
 * ostaje na mjestu svog kola), kup i ostalo po početku.
 */
export function poKolima(utakmice: Match[]): Match[] {
  const poId = new Map<number, Match>();

  for (const m of utakmice) if (m.id != null && !poId.has(m.id)) poId.set(m.id, m);

  return [...poId.values()].sort(
    (a, b) =>
      (brojKola(a) ?? Infinity) - (brojKola(b) ?? Infinity) ||
      (a.kickoffAtUtcMs ?? Infinity) - (b.kickoffAtUtcMs ?? Infinity),
  );
}

export interface NasPolozaj {
  mjesto: number;
  bodovi: number;
  /** Zadnjih do pet ishoda, najstariji prvi. */
  forma: MatchOutcome[];
}

/** Naš red u prikazanoj tablici, za semafor heroja. */
export function nasPolozaj(prikaz: PrikazTablice, ourTeamId: number): NasPolozaj | null {
  if (prikaz.vrsta !== "tekuca" && prikaz.vrsta !== "zavrsena") return null;

  const nas = prikaz.tablica.find((r) => r.team?.id === ourTeamId);

  if (nas?.position == null) return null;

  return { mjesto: nas.position, bodovi: nas.points, forma: nas.form.slice(-5) };
}

/**
 * Indeksira se samo natjecanje aktivne sezone. Stranica prošle sezone ostaje
 * dostupna (stari linkovi), ali je `noindex` i nije u sitemapu.
 */
export function indeksirati(natjecanje: Competition, aktivnaSezona: number | null): boolean {
  return aktivnaSezona != null && sezonaIzNaziva(natjecanje.name) === aktivnaSezona;
}
