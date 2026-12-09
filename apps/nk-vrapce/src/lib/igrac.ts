import { slugify } from "@/lib/helpers/slug";
import type { Competition, Match, MatchOutcome, PlayerAppearance, PlayerCompetitionRecord } from "@/types/hns";
import type { BreadcrumbListJsonLd, PersonJsonLd } from "@/types/jsonld";
import { nazivNatjecanja, putanjaNatjecanja } from "./natjecanje";
import { oznakaSezone, sezonaIzNaziva, sezonaZaDatum } from "./sezona";
import { putanjaUtakmice, type OdlukaSluga } from "./utakmica";

/**
 * Model profila igrača: čiste odluke iz domain tipova, bez dohvaćanja.
 * Profil je razdvojen po natjecanjima, bez zbroja kroz natjecanja.
 */

export interface OsobaIgraca {
  personId: number;
  /** Puno ime kako ga piše HNS (ili CMS kad igrač nije nastupio). */
  ime: string;
}

/** `andrej-saronja-210819`: ime bez dijakritika, HNS `personId` na kraju. */
export function slugIgraca(igrac: OsobaIgraca): string {
  return [slugify(igrac.ime) || "igrac", igrac.personId].join("-");
}

export function putanjaIgraca(igrac: OsobaIgraca): string {
  return `/igraci/${slugIgraca(igrac)}`;
}

/** Što ruta radi sa slugom kad zna igrača iz njegovog `personId`: prikaz, 308 na kanonski ili 404. */
export function odlukaSlugaIgraca(slug: string, igrac: OsobaIgraca | null): OdlukaSluga {
  if (!igrac) return { vrsta: "nema" };

  return slug === slugIgraca(igrac) ? { vrsta: "prikazi" } : { vrsta: "preusmjeri", putanja: putanjaIgraca(igrac) };
}

/** Uzrasti od najstarijeg; "Limači 2017." je limač. */
const UZRASTI = ["Seniori", "Juniori", "Kadeti", "Pioniri", "Mlađi pioniri", "Limači", "Zagići"];

/** Redni broj kategorije: seniori prvi, zatim od starije prema mlađoj. */
export function rangKategorije(kategorija: string): number {
  const i = UZRASTI.findIndex((u) => kategorija === u || kategorija.startsWith(`${u} `));

  return i < 0 ? UZRASTI.length : i;
}

export interface BrojkeNatjecanja {
  nastupi: number;
  /** `null` kad HNS minute ne vodi (ZNL mlađih kategorija); nikad 0 umjesto nepoznatog. */
  minute: number | null;
  golovi: number;
  zuti: number;
  crveni: number;
}

export interface NastupIgraca {
  utakmica: Match;
  /** Stranica utakmice; `null` kad je HNS uskraćuje. */
  putanja: string | null;
  /** Ishod iz kuta igračeve momčadi. */
  ishod: MatchOutcome | null;
  minute: number | null;
  golovi: number;
  autogolovi: number;
  zuti: boolean;
  crveni: boolean;
}

export interface BlokNatjecanja {
  natjecanje: Competition & { id: number };
  putanja: string;
  naziv: string;
  kategorija: string;
  seniori: boolean;
  kup: boolean;
  /** "Sezona 2026./27."; `null` kad se sezona ne da odrediti. */
  sezona: string | null;
  brojke: BrojkeNatjecanja;
  /** Najnoviji prvi. */
  nastupi: NastupIgraca[];
}

export interface ProfilIgraca {
  /** Natjecanja aktivne sezone, seniori prvi. */
  blokovi: BlokNatjecanja[];
  /** Ranije sezone, najnovija prva, unutar sezone istim redom. */
  prethodne: BlokNatjecanja[];
}

function jeKup(c: Competition): boolean {
  return c.showStandings === false || /kup/iu.test(c.name);
}

function nastupIgraca(n: PlayerAppearance): NastupIgraca {
  const m = n.match;

  return {
    utakmica: m,
    putanja: m.id != null && m.allowDetail !== false ? putanjaUtakmice(m) : null,
    ishod: m.liveStatus === "PLAYED" ? m.teamResult : null,
    minute: n.minutesPlayed,
    golovi: n.goals,
    autogolovi: n.ownGoals,
    zuti: n.yellowCard,
    crveni: n.redCard || n.secondYellow,
  };
}

/**
 * Natjecanja igrača razdvojena na aktivnu i ranije sezone. Naziv i kategorija
 * dolaze iz popisa natjecanja po idu (statistika igrača piše nazive drukčije),
 * a sezona iz naziva ili, kad je naziv nema, iz datuma zadnjeg nastupa.
 */
export function profilIgraca(p: {
  zapisi: PlayerCompetitionRecord[];
  nastupi: PlayerAppearance[];
  natjecanja: Competition[];
  aktivnaSezona: number | null;
}): ProfilIgraca {
  const poId = new Map(p.natjecanja.flatMap((c) => (c.id != null ? [[c.id, c] as const] : [])));
  const blokovi = p.zapisi.flatMap((z): (BlokNatjecanja & { pocetak: number | null })[] => {
    const id = z.competition?.id;

    if (id == null || z.matchesPlayed <= 0) return [];

    const natjecanje = { ...(poId.get(id) ?? z.competition!), id };
    const { naziv, kategorija, seniori } = nazivNatjecanja(natjecanje);
    const nastupi = p.nastupi
      // popis nastupa HNS-a sadrži i utakmice na klupi; 0 minuta znači da igrač nije ušao
      .filter((n) => n.match.competition?.id === id && n.minutesPlayed !== 0)
      .sort((a, b) => (b.match.kickoffAtUtcMs ?? 0) - (a.match.kickoffAtUtcMs ?? 0))
      .map(nastupIgraca);
    const zadnji = nastupi[0]?.utakmica.kickoffAtUtcMs;
    const pocetak = sezonaIzNaziva(natjecanje.name) ?? (zadnji != null ? sezonaZaDatum(zadnji) : null);

    return [
      {
        natjecanje,
        putanja: putanjaNatjecanja(natjecanje),
        naziv,
        kategorija,
        seniori,
        kup: jeKup(natjecanje),
        sezona: pocetak == null ? null : oznakaSezone(pocetak),
        pocetak,
        brojke: {
          nastupi: z.matchesPlayed,
          minute: z.minutesPlayed,
          golovi: z.goals,
          zuti: z.yellowCards,
          crveni: z.redCards,
        },
        nastupi,
      },
    ];
  });

  blokovi.sort(
    (a, b) =>
      (b.pocetak ?? -1) - (a.pocetak ?? -1) ||
      rangKategorije(a.kategorija) - rangKategorije(b.kategorija) ||
      Number(a.kup) - Number(b.kup) ||
      b.brojke.nastupi - a.brojke.nastupi ||
      a.naziv.localeCompare(b.naziv, "hr"),
  );

  const aktivna = (b: { pocetak: number | null }) => p.aktivnaSezona != null && b.pocetak === p.aktivnaSezona;
  const bezPocetka = blokovi.map(({ pocetak, ...b }) => ({ blok: b, aktivna: aktivna({ pocetak }) }));

  return {
    blokovi: bezPocetka.filter((b) => b.aktivna).map((b) => b.blok),
    prethodne: bezPocetka.filter((b) => !b.aktivna).map((b) => b.blok),
  };
}

/** `Person` profila; klub je `memberOf`, fotografija samo kad postoji. */
export function personJsonLd(
  igrac: OsobaIgraca,
  { baseUrl, klub, fotka }: { baseUrl: string; klub: string; fotka: string | null },
): PersonJsonLd {
  const base = baseUrl.replace(/\/+$/, "");
  const jsonLd: PersonJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: igrac.ime,
    url: `${base}${putanjaIgraca(igrac)}`,
    memberOf: { "@type": "SportsTeam", name: klub, sport: "Football", url: `${base}/` },
  };

  if (fotka) jsonLd.image = fotka.startsWith("http") ? fotka : `${base}${fotka}`;

  return jsonLd;
}

/** Početna › kadar kategorije › igrač. */
export function breadcrumbIgraca(
  igrac: OsobaIgraca,
  kadar: { naziv: string; putanja: string },
  baseUrl: string,
): BreadcrumbListJsonLd {
  const base = baseUrl.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Početna", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: kadar.naziv, item: `${base}${kadar.putanja}` },
      { "@type": "ListItem", position: 3, name: igrac.ime, item: `${base}${putanjaIgraca(igrac)}` },
    ],
  };
}
