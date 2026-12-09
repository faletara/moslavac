import { isFinished } from "@/lib/hns/matchStatus";
import type { Competition, Match, MatchOutcome, PlayerAppearance, PlayerCompetitionRecord } from "@/types/hns";
import type { BreadcrumbListJsonLd, PersonJsonLd } from "@/types/jsonld";
import { jeKup, nazivNatjecanja, putanjaNatjecanja } from "./natjecanje";
import { oznakaSezone, sezonaIzNaziva, sezonaZaDatum } from "./sezona";
import { putanjaIgraca, type OsobaIgraca } from "./putanjaIgraca";
import { apsolutniUrl, mrvice } from "./seo";
import { putanjaUtakmice } from "./utakmica";

/**
 * Model profila igrača: čiste odluke iz domain tipova, bez dohvaćanja.
 * Profil je razdvojen po natjecanjima, bez zbroja kroz natjecanja, i pokazuje
 * samo aktivnu sezonu.
 */

export { odlukaSlugaIgraca, putanjaIgraca, slugIgraca, type OsobaIgraca } from "./putanjaIgraca";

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
}

/** Natjecanje aktivne sezone u kojem je igrač nastupio; sezona se uparuje po idu natjecanja. */
function nastupioUSezoni(z: PlayerCompetitionRecord, natjecanjaSezone: ReadonlySet<number>): boolean {
  return z.competition?.id != null && z.matchesPlayed > 0 && natjecanjaSezone.has(z.competition.id);
}

/**
 * Ima li igrač stranicu profila: nastupio je u aktivnoj sezoni ili je u
 * CMS-ovom kadru. Isto pravilo odlučuje o ruti profila i o svakoj poveznici
 * na nju (postave, tijek, strijelci), pa poveznica nikad ne vodi na 404.
 */
export function imaProfil(p: {
  zapisi: PlayerCompetitionRecord[];
  natjecanjaSezone: ReadonlySet<number>;
  cms: boolean;
}): boolean {
  return p.cms || p.zapisi.some((z) => nastupioUSezoni(z, p.natjecanjaSezone));
}

function nastupIgraca(n: PlayerAppearance): NastupIgraca {
  const m = n.match;

  return {
    utakmica: m,
    putanja: m.id != null && m.allowDetail !== false ? putanjaUtakmice(m) : null,
    ishod: isFinished(m) ? m.teamResult : null,
    minute: n.minutesPlayed,
    golovi: n.goals,
    autogolovi: n.ownGoals,
    zuti: n.yellowCard,
    crveni: n.redCard || n.secondYellow,
  };
}

/**
 * Natjecanja igrača u aktivnoj sezoni, po idu natjecanja (naziv ne nosi uvijek
 * sezonu). Naziv i kategorija dolaze iz popisa natjecanja po idu (statistika
 * igrača piše nazive drukčije), a oznaka sezone iz naziva ili, kad je naziv
 * nema, iz datuma zadnjeg nastupa.
 */
export function profilIgraca(p: {
  zapisi: PlayerCompetitionRecord[];
  nastupi: PlayerAppearance[];
  natjecanja: Competition[];
  natjecanjaSezone: ReadonlySet<number>;
}): ProfilIgraca {
  const poId = new Map(p.natjecanja.flatMap((c) => (c.id != null ? [[c.id, c] as const] : [])));
  const blokovi = p.zapisi.flatMap((z): BlokNatjecanja[] => {
    const id = z.competition?.id;

    if (id == null || !nastupioUSezoni(z, p.natjecanjaSezone)) return [];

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
      rangKategorije(a.kategorija) - rangKategorije(b.kategorija) ||
      Number(a.kup) - Number(b.kup) ||
      b.brojke.nastupi - a.brojke.nastupi ||
      a.naziv.localeCompare(b.naziv, "hr"),
  );

  return { blokovi };
}

/** `Person` profila; klub je `memberOf` kao veza na organizaciju iz layouta, fotografija samo kad postoji. */
export function personJsonLd(
  igrac: OsobaIgraca,
  { baseUrl, fotka }: { baseUrl: string; fotka: string | null },
): PersonJsonLd {
  const jsonLd: PersonJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: igrac.ime,
    url: apsolutniUrl(baseUrl, putanjaIgraca(igrac)),
    memberOf: { "@id": apsolutniUrl(baseUrl, "/#organization") },
  };

  if (fotka) jsonLd.image = fotka.startsWith("http") ? fotka : apsolutniUrl(baseUrl, fotka);

  return jsonLd;
}

/** Početna › kadar kategorije › igrač. */
export function breadcrumbIgraca(
  igrac: OsobaIgraca,
  kadar: { naziv: string; putanja: string },
  baseUrl: string,
): BreadcrumbListJsonLd {
  return mrvice(baseUrl, [kadar, { naziv: igrac.ime, putanja: putanjaIgraca(igrac) }]);
}
