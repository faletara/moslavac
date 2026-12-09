import { slugify } from "@/lib/helpers/slug";
import { isCalledOff, isFinished, isLive } from "@/lib/hns/matchStatus";
import type { Competition, Match } from "@/types/hns";
import type { BreadcrumbListJsonLd } from "@/types/jsonld";
import { LIVE_WINDOW_BEFORE_MS } from "@/lib/hns/livePolling";
import { competitionLabel, imaSatnicu, zagrebDate, zagrebDayKey } from "./format";
import { jeKup } from "./natjecanje";
import { aktivnaSezona, oznakaSezone, sezonaIzNaziva } from "./sezona";
import { apsolutniUrl, mrvice } from "./seo";
import { putanjaUtakmice } from "./utakmica";

/**
 * Model stranica rasporeda (`/utakmice` i `/utakmice/<kategorija>`): čiste
 * odluke iz domain tipova, bez dohvaćanja.
 */

export interface Kategorija {
  /** "juniori", "mladi-pioniri": nikad ne završava brojem, pa se ne miješa sa slugom utakmice. */
  slug: string;
  /** "Juniori", "Mlađi pioniri" */
  naziv: string;
}

/** Uzrasti od najstarijeg, s genitivom za opis; godišta (Limači 2017., 2018.) dijele stranicu svog uzrasta. */
const UZRASTI: [naziv: string, genitiv: string][] = [
  ["Seniori", "seniora"],
  ["Juniori", "juniora"],
  ["Kadeti", "kadeta"],
  ["Pioniri", "pionira"],
  ["Mlađi pioniri", "mlađih pionira"],
  ["Limači", "limača"],
  ["Zagići", "zagića"],
];

const KATEGORIJE: Kategorija[] = UZRASTI.map(([naziv]) => ({ slug: slugify(naziv), naziv }));

const GENITIV = new Map(UZRASTI);

export function jeKategorija(slug: string): boolean {
  return KATEGORIJE.some((k) => k.slug === slug);
}

export function kategorijaZaSlug(slug: string): Kategorija | null {
  return KATEGORIJE.find((k) => k.slug === slug) ?? null;
}

export function kategorijaUtakmice(m: Match): Kategorija | null {
  if (!m.competition) return null;

  const { uzrast } = competitionLabel(m.competition.name);

  return KATEGORIJE.find((k) => k.naziv === uzrast) ?? null;
}

/** Kategorije koje imaju utakmice, od seniora prema najmlađima. */
export function kategorijeRasporeda(utakmice: Match[]): Kategorija[] {
  const prisutne = new Set(utakmice.map((m) => kategorijaUtakmice(m)?.slug));

  return KATEGORIJE.filter((k) => prisutne.has(k.slug));
}

const MJESECI = [
  "Siječanj",
  "Veljača",
  "Ožujak",
  "Travanj",
  "Svibanj",
  "Lipanj",
  "Srpanj",
  "Kolovoz",
  "Rujan",
  "Listopad",
  "Studeni",
  "Prosinac",
];

export interface Mjesec {
  /** "2026-12"; utakmice bez termina imaju "bez-termina". */
  kljuc: string;
  /** "Prosinac 2026" */
  naslov: string;
  utakmice: Match[];
}

export interface RasporedStranice {
  /** Sve kategorije sezone, za chipove; ne ovisi o odabranoj. */
  kategorije: Kategorija[];
  /** Na `/utakmice` sljedeća utakmica svake kategorije, na stranici kategorije jedna. */
  sljedece: Match[];
  /** Od današnjeg dana kronološki, po mjesecima; na kraju utakmice bez termina. */
  nadolazece: Mjesec[];
  /**
   * Odigrane i prošle otkazane, od najnovije. Na `/utakmice` samo iz tekućeg
   * i prethodnog kalendarskog mjeseca; stranica kategorije ima cijelu sezonu.
   */
  odigrane: Mjesec[];
  brojOdigranih: number;
  /** Odigrane su skraćene na zadnja dva mjeseca, pa stranica vodi na kategorije za sve rezultate. */
  skraceneOdigrane: boolean;
  /** Na `/utakmice` raspored ide do kraja sljedećeg kalendarskog mjeseca; ostatak je na stranicama kategorija. */
  skraceneNadolazece: boolean;
  /** "Sezona 2026./27."; `null` kad nijedno natjecanje ne nosi sezonu. */
  sezona: string | null;
  /** Utakmice čiji redak rezultat i minutu dohvaća s rute uživo (vidi `moguceUzivo`). */
  uzivo: number[];
}

/** Koliko dugo CDN drži HTML rasporeda (`revalidate` stranica). */
export const TRAJANJE_HTMLA_MS = 86_400_000;

/** Kraj prozora uživo nakon početka, kao u `liveFetchPlan` (produžeci, kasni kraj). */
const PROZOR_NAKON_MS = 3 * 60 * 60 * 1000;

/**
 * Utakmice koje mogu biti uživo dok je ovaj HTML na CDN-u (ADR 0003: stranica
 * ostaje statična). Samo njihovi redci postaju otoci s `useLiveMatch`, koji
 * rutu zove tek kad se prozor stvarno otvori. Bez satnice nema prozora.
 */
export function moguceUzivo(utakmice: Match[], nowMs: number, trajanjeMs = TRAJANJE_HTMLA_MS): number[] {
  return utakmice.flatMap((m) => {
    const ms = m.kickoffAtUtcMs;

    if (m.id == null || ms == null || !imaSatnicu(ms) || isFinished(m) || isCalledOff(m)) return [];

    const otvara = ms - LIVE_WINDOW_BEFORE_MS;
    const zatvara = ms + PROZOR_NAKON_MS;

    return otvara <= nowMs + trajanjeMs && zatvara >= nowMs ? [m.id] : [];
  });
}

/** "2026-12" po zagrebačkom vremenu. */
function kljucMjeseca(ms: number): string {
  const d = zagrebDate(ms);

  return `${d.year}-${String(d.month).padStart(2, "0")}`;
}

function prethodniMjesec(nowMs: number): string {
  const d = zagrebDate(nowMs);
  const [godina, mjesec] = d.month === 1 ? [d.year - 1, 12] : [d.year, d.month - 1];

  return `${godina}-${String(mjesec).padStart(2, "0")}`;
}

function sljedeciMjesec(nowMs: number): string {
  const d = zagrebDate(nowMs);
  const [godina, mjesec] = d.month === 12 ? [d.year + 1, 1] : [d.year, d.month + 1];

  return `${godina}-${String(mjesec).padStart(2, "0")}`;
}

function poMjesecima(utakmice: Match[]): Mjesec[] {
  const grupe = new Map<string, Mjesec>();

  for (const m of utakmice) {
    const ms = m.kickoffAtUtcMs;
    const d = ms != null ? zagrebDate(ms) : null;
    const kljuc = ms != null ? kljucMjeseca(ms) : "bez-termina";
    const naslov = d ? `${MJESECI[d.month - 1]} ${d.year}` : "Termin nije objavljen";
    const grupa = grupe.get(kljuc) ?? { kljuc, naslov, utakmice: [] };

    grupa.utakmice.push(m);
    grupe.set(kljuc, grupa);
  }

  return [...grupe.values()];
}

/**
 * Odigrana je utakmica s rezultatom i svaka koja je počela prije današnjeg
 * dana (prošla otkazana ili HNS još nije upisao rezultat). Utakmica u tijeku
 * i sve današnje stoje među budućima cijeli dan.
 */
function jeOdigrana(m: Match, danas: string): boolean {
  if (isLive(m)) return false;
  if (isFinished(m)) return true;

  return m.kickoffAtUtcMs != null && zagrebDayKey(m.kickoffAtUtcMs) < danas;
}

function sezonaUtakmice(m: Match): number | null {
  return m.competition ? sezonaIzNaziva(m.competition.name) : null;
}

export function rasporedStranice(
  sve: Match[],
  { kategorija, nowMs }: { kategorija: string | null; nowMs: number },
): RasporedStranice {
  const pocetak = aktivnaSezona(sve);
  // natjecanje bez sezone u nazivu ostaje: sezonu mu je dao popis sezone po idu (`natjecanjaSezone`)
  const sezona = pocetak == null ? sve : sve.filter((m) => (sezonaUtakmice(m) ?? pocetak) === pocetak);
  const kategorije = kategorijeRasporeda(sezona);
  const utakmice = sezona.filter((m) => kategorija == null || kategorijaUtakmice(m)?.slug === kategorija);
  const danas = zagrebDayKey(nowMs);
  const redom = [...utakmice].sort(
    (a, b) => (a.kickoffAtUtcMs ?? Infinity) - (b.kickoffAtUtcMs ?? Infinity) || (a.id ?? 0) - (b.id ?? 0),
  );
  const odigraneSezone = redom.filter((m) => jeOdigrana(m, danas)).reverse();
  const odMjeseca = prethodniMjesec(nowMs);
  const odigrane =
    kategorija == null ? odigraneSezone.filter((m) => m.kickoffAtUtcMs != null && kljucMjeseca(m.kickoffAtUtcMs) >= odMjeseca) : odigraneSezone;
  const nadolazece = redom.filter((m) => !jeOdigrana(m, danas));
  const doMjeseca = sljedeciMjesec(nowMs);
  const prikazane =
    kategorija == null
      ? nadolazece.filter((m) => m.kickoffAtUtcMs == null || kljucMjeseca(m.kickoffAtUtcMs) <= doMjeseca)
      : nadolazece;
  const sljedece = kategorije.flatMap((k) => {
    const prva = nadolazece.find((m) => !isCalledOff(m) && m.kickoffAtUtcMs != null && kategorijaUtakmice(m)?.slug === k.slug);

    return prva ? [prva] : [];
  });

  return {
    kategorije,
    sljedece,
    nadolazece: poMjesecima(prikazane),
    odigrane: poMjesecima(odigrane),
    brojOdigranih: odigrane.length,
    skraceneOdigrane: odigrane.length < odigraneSezone.length,
    skraceneNadolazece: prikazane.length < nadolazece.length,
    sezona: pocetak == null ? null : oznakaSezone(pocetak),
    uzivo: moguceUzivo(nadolazece, nowMs),
  };
}

export function putanjaRasporeda(kategorija: Kategorija | null): string {
  return kategorija ? `/utakmice/${kategorija.slug}` : "/utakmice";
}

/** Naslov (uz predložak "| NK Vrapče" iz layouta), opis i kanonski URL. */
export function metaRasporeda(
  kategorija: Kategorija | null,
  sezona: string | null,
): { title: string; description: string; canonical: string } {
  if (!kategorija) {
    return {
      title: "Utakmice — raspored i rezultati",
      description: ["Raspored i rezultati svih kategorija NK Vrapče, od seniora do limača.", sezona]
        .filter(Boolean)
        .join(" "),
      canonical: putanjaRasporeda(null),
    };
  }

  return {
    title: `${kategorija.naziv} — raspored i rezultati`,
    description: [
      `Raspored i rezultati ${GENITIV.get(kategorija.naziv)} NK Vrapče: datum, satnica, igralište i ishod svake utakmice.`,
      sezona,
    ]
      .filter(Boolean)
      .join(" "),
    canonical: putanjaRasporeda(kategorija),
  };
}

export interface ItemListJsonLd {
  "@context": "https://schema.org";
  "@type": "ItemList";
  itemListElement: { "@type": "ListItem"; position: number; url: string }[];
}

/**
 * Mrvice do stranice i popis URL-ova stranica utakmica (sažetak s
 * poveznicama na detalje); utakmica čiju stranicu HNS uskraćuje nije u popisu.
 */
export function rasporedJsonLd({
  kategorija,
  utakmice,
  baseUrl,
}: {
  kategorija: Kategorija | null;
  utakmice: Match[];
  baseUrl: string;
}): [BreadcrumbListJsonLd, ItemListJsonLd] {
  return [
    mrvice(baseUrl, [
      { naziv: "Utakmice", putanja: "/utakmice" },
      ...(kategorija ? [{ naziv: kategorija.naziv, putanja: putanjaRasporeda(kategorija) }] : []),
    ]),
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: utakmice
        .filter((m) => m.id != null && m.allowDetail !== false)
        .map((m, i) => ({ "@type": "ListItem", position: i + 1, url: apsolutniUrl(baseUrl, putanjaUtakmice(m)) })),
    },
  ];
}

/**
 * Lige kategorije za blok "Na tablici": natjecanja s tablicom, bez kupa. Kad
 * kategorija ima dvije ekipe u dvije lige (pioniri), obje, prvo ona u kojoj
 * imamo više utakmica.
 */
export function ligeKategorije(utakmice: Match[], kategorija: string): (Competition & { id: number })[] {
  const broj = new Map<number, { liga: Competition & { id: number }; n: number }>();

  for (const m of utakmice) {
    const c = m.competition;

    if (c?.id == null || jeKup(c) || kategorijaUtakmice(m)?.slug !== kategorija) continue;

    const zapis = broj.get(c.id) ?? { liga: { ...c, id: c.id }, n: 0 };

    zapis.n++;
    broj.set(c.id, zapis);
  }

  return [...broj.values()].sort((a, b) => b.n - a.n).map((z) => z.liga);
}

/** Glavna liga kategorije: ona u kojoj imamo najviše utakmica. */
export function ligaKategorije(utakmice: Match[], kategorija: string): (Competition & { id: number }) | null {
  return ligeKategorije(utakmice, kategorija)[0] ?? null;
}

/**
 * Liga za poveznicu "Tablica": seniorska liga koju imenuje filtar tenanta
 * (`hns.seniorCompetitionFilter`, npr. "Treća"), bez kupa. Bez filtra, ili kad
 * mu ništa u sezoni ne odgovara (klub je promijenio rang), `ligaKategorije`.
 */
export function ligaTablice(utakmice: Match[], filter: string | null): (Competition & { id: number }) | null {
  const trazeno = filter?.trim().toLocaleLowerCase("hr");
  const poFiltru = trazeno
    ? utakmice.find(
        (m) =>
          m.competition?.id != null &&
          !jeKup(m.competition) &&
          kategorijaUtakmice(m)?.slug === "seniori" &&
          m.competition.name.toLocaleLowerCase("hr").includes(trazeno),
      )?.competition
    : null;

  return poFiltru?.id != null ? { ...poFiltru, id: poFiltru.id } : ligaKategorije(utakmice, "seniori");
}
