import { slugify } from "@/lib/helpers/slug";
import { isCalledOff, isFinished } from "@/lib/hns/matchStatus";
import type { Competition, Match, PlayerCompetitionRecord } from "@/types/hns";
import type { PersonJsonLd, SportsTeamJsonLd } from "@/types/jsonld";
import type { RosterEntry, RosterPosition } from "@/types/roster";
import { competitionLabel } from "./format";
import { putanjaIgraca, rangKategorije } from "./igrac";
import { jeKup, nazivNatjecanja } from "./natjecanje";
import { kategorijaZaSlug } from "./raspored";
import { razdvojiIme } from "./momcad";
import { odlukaSluga, type OdlukaSluga } from "./kanonski";
import { apsolutniUrl } from "./seo";

/**
 * Model stranice momčadi: kadar kategorije je HNS-first (tko je nastupio u
 * aktivnoj sezoni), a CMS ga dopunjuje brojem, pozicijom, kapetanom i fotkom.
 */

type SId = Competition & { id: number };

export interface KategorijaKadra {
  /** "Mlađi pioniri" */
  naziv: string;
  /** "mladi-pioniri" */
  slug: string;
  /** Natjecanja kategorije u aktivnoj sezoni (liga, kup, druga liga). */
  natjecanja: SId[];
}

/**
 * Kategorije iz natjecanja aktivne sezone, iste kao na `/utakmice`: po uzrastu
 * (godišta limača dijele kadar), seniori prvi pa od starije prema mlađoj.
 */
export function kategorijeKadra(natjecanja: SId[]): KategorijaKadra[] {
  const poSlugu = new Map<string, KategorijaKadra>();

  for (const n of natjecanja) {
    const kategorija = kategorijaZaSlug(slugify(competitionLabel(n.name).uzrast));

    if (!kategorija) continue;

    const k = poSlugu.get(kategorija.slug) ?? { ...kategorija, natjecanja: [] };

    if (!k.natjecanja.some((p) => p.id === n.id)) k.natjecanja.push(n);
    poSlugu.set(k.slug, k);
  }

  return [...poSlugu.values()].sort((a, b) => rangKategorije(a.naziv) - rangKategorije(b.naziv));
}

/** Seniori su glavni kadar na `/momcad`; ostale kategorije imaju svoju stranicu. */
export function putanjaKadra(k: Pick<KategorijaKadra, "slug">): string {
  return k.slug === "seniori" ? "/momcad" : `/momcad/${k.slug}`;
}

export type OdlukaKategorije = Exclude<OdlukaSluga, { vrsta: "prikazi" }> | { vrsta: "prikazi"; kategorija: KategorijaKadra };

export function odlukaKategorije(slug: string, kategorije: KategorijaKadra[]): OdlukaKategorije {
  const kategorija = kategorije.find((k) => k.slug === slug);

  if (!kategorija) return { vrsta: "nema" };

  const odluka = odlukaSluga(slug, kategorija, putanjaKadra);

  return odluka.vrsta === "prikazi" ? { vrsta: "prikazi", kategorija } : odluka;
}

export interface BrojkeKadra {
  /** Liga iz koje su brojke ("Treća NL Centar"); `null` kad je igrač igrao samo kup. */
  liga: string | null;
  nastupi: number;
  golovi: number;
  /** `null` kad ih liga ne vodi; nikad 0 umjesto nepoznatog. */
  minute: number | null;
  /** Nastupio je u bilo kojem natjecanju kategorije (i kupu), pa je u kadru. */
  uKadru: boolean;
}

/**
 * Brojke igrača u kategoriji iz jedne lige, bez zbroja lige i kupa. Kad je
 * igrao u dvije lige kategorije (godišta), vrijedi ona s više nastupa.
 */
export function brojkeKategorije(zapisi: PlayerCompetitionRecord[], natjecanja: Competition[]): BrojkeKadra {
  const svoji = zapisi.filter((z) => z.matchesPlayed > 0 && natjecanja.some((n) => n.id === z.competition?.id));
  const liga = svoji
    .flatMap((z) => {
      const n = natjecanja.find((d) => d.id === z.competition?.id);

      return n && !jeKup(n) ? [{ z, n }] : [];
    })
    .sort((a, b) => b.z.matchesPlayed - a.z.matchesPlayed)[0];

  return {
    liga: liga ? nazivNatjecanja(liga.n).naziv : null,
    nastupi: liga?.z.matchesPlayed ?? 0,
    golovi: liga?.z.goals ?? 0,
    minute: liga?.z.minutesPlayed ?? null,
    uKadru: svoji.length > 0,
  };
}

/** Naš igrač u postavi jedne odigrane utakmice kategorije. */
export interface NastupUPostavi {
  personId: number;
  ime: string;
  broj: number | null;
  vratar: boolean;
  kickoffMs: number;
}

export interface ClanKadra {
  kljuc: string;
  personId: number | null;
  ime: string;
  prezime: string;
  /** Broj iz CMS-a, inače stalan broj s dresa iz postava. */
  broj: number | null;
  pozicija: string | null;
  kapetan: boolean;
  fotka: string | null;
  /** `null` kad igrač nije nastupio (samo CMS) ili se statistika nije dohvatila. */
  brojke: BrojkeKadra | null;
  putanja: string | null;
  samoCms: boolean;
}

export interface GrupaKadra {
  naziv: string;
  clanovi: ClanKadra[];
}

const GRUPE: { naziv: string; pozicija: Exclude<RosterPosition, "trener"> | null; oznaka: string | null }[] = [
  { naziv: "Vratari", pozicija: "vratar", oznaka: "Vratar" },
  { naziv: "Obrana", pozicija: "obrambeni", oznaka: "Obrana" },
  { naziv: "Vezni red", pozicija: "vezni", oznaka: "Vezni" },
  { naziv: "Napad", pozicija: "napadac", oznaka: "Napad" },
  { naziv: "Igrači", pozicija: null, oznaka: null },
];

/**
 * Broj s dresa iz postava. HNS ga ne drži na igraču, a u mlađim kategorijama
 * se mijenja od utakmice do utakmice, pa vrijedi samo kad ga je igrač nosio u
 * svim postavama (barem dvije) i kad ga ne nosi nitko drugi. CMS broj ima
 * prednost i zauzima svoj broj.
 */
function stalniBrojevi(postave: NastupUPostavi[], zauzeti: Map<number, number>): Map<number, number> {
  const poIgracu = new Map<number, (number | null)[]>();

  for (const n of postave) poIgracu.set(n.personId, [...(poIgracu.get(n.personId) ?? []), n.broj]);

  const kandidati = [...poIgracu].flatMap(([personId, brojevi]) => {
    const [prvi] = brojevi;

    return prvi != null && brojevi.length >= 2 && brojevi.every((b) => b === prvi) && !zauzeti.has(personId)
      ? [{ personId, broj: prvi, puta: brojevi.length }]
      : [];
  });
  const cmsBrojevi = new Set(zauzeti.values());
  const stalni = new Map<number, number>();

  for (const k of kandidati) {
    const isti = kandidati.filter((d) => d.broj === k.broj);
    const najvise = Math.max(...isti.map((d) => d.puta));
    const jedini = isti.filter((d) => d.puta === najvise).length === 1;

    if (!cmsBrojevi.has(k.broj) && jedini && k.puta === najvise) stalni.set(k.personId, k.broj);
  }

  return stalni;
}

/**
 * Kadar kategorije po grupama. Pozicija i fotka su iz CMS-a (fotka iz HNS-a
 * kad je CMS nema); HNS zna samo vratara,
 * pa bez CMS-a ostaju Vratari i Igrači. Igrač samo s klupe (0 nastupa) nije u
 * kadru. Unutar grupe više nastupa prvo, zatim prezime.
 */
export function spojiKadar(p: {
  postave: NastupUPostavi[];
  /** Brojke po `personId`; igrač bez unosa nema dohvaćenu statistiku. */
  brojke: Map<number, BrojkeKadra>;
  roster: RosterEntry[];
  /** HNS ime i fotka po `personId`, iz detalja igrača. */
  osobe: Record<number, { ime: string; fotka: string | null }>;
}): GrupaKadra[] {
  const zadnja = new Map<number, NastupUPostavi>();
  const vratar = new Set<number>();

  for (const n of p.postave) {
    const prije = zadnja.get(n.personId);

    if (!prije || n.kickoffMs >= prije.kickoffMs) zadnja.set(n.personId, n);
    if (n.vratar) vratar.add(n.personId);
  }

  const cms = new Map(p.roster.filter((r) => r.personId > 0 && r.position !== "trener").map((r) => [r.personId, r]));
  const brojevi = stalniBrojevi(
    p.postave,
    new Map(p.roster.flatMap((r) => (r.personId > 0 && r.position !== "trener" && r.jerseyNumber != null ? [[r.personId, r.jerseyNumber]] : []))),
  );
  const clanovi: { grupa: number; clan: ClanKadra }[] = [];

  for (const [personId, n] of zadnja) {
    const brojke = p.brojke.get(personId) ?? null;

    if (brojke && !brojke.uKadru) continue;

    const r = cms.get(personId);
    const ime = p.osobe[personId]?.ime || n.ime;
    const grupa = r ? GRUPE.findIndex((g) => g.pozicija === r.position) : vratar.has(personId) ? 0 : GRUPE.length - 1;

    clanovi.push({
      grupa,
      clan: {
        kljuc: `hns-${personId}`,
        personId,
        ...razdvojiIme(ime),
        broj: r?.jerseyNumber ?? brojevi.get(personId) ?? null,
        pozicija: GRUPE[grupa].oznaka,
        kapetan: r?.captain ?? false,
        // CMS prvi: u CMS-u su obrađeni HNS portreti; sirova HNS fotka je zamjena.
        fotka: r?.photo?.cardUrl || p.osobe[personId]?.fotka || null,
        brojke,
        putanja: putanjaIgraca({ personId, ime }),
        samoCms: false,
      },
    });
  }

  for (const r of p.roster) {
    if (r.position === "trener" || (r.personId > 0 && zadnja.has(r.personId))) continue;

    const ime = (r.personId > 0 && p.osobe[r.personId]?.ime) || r.displayName;
    const grupa = GRUPE.findIndex((g) => g.pozicija === r.position);

    clanovi.push({
      grupa,
      clan: {
        kljuc: `cms-${r.id}`,
        personId: r.personId > 0 ? r.personId : null,
        ...razdvojiIme(r.displayName),
        broj: r.jerseyNumber,
        pozicija: GRUPE[grupa].oznaka,
        kapetan: r.captain,
        fotka: r.photo?.cardUrl || (r.personId > 0 && p.osobe[r.personId]?.fotka) || null,
        brojke: null,
        putanja: r.personId > 0 ? putanjaIgraca({ personId: r.personId, ime }) : null,
        samoCms: true,
      },
    });
  }

  return GRUPE.flatMap((g, i) => {
    const uGrupi = clanovi
      .flatMap((c) => (c.grupa === i ? [c.clan] : []))
      .sort(
        (a, b) =>
          (b.brojke?.nastupi ?? -1) - (a.brojke?.nastupi ?? -1) ||
          a.prezime.localeCompare(b.prezime, "hr") ||
          a.ime.localeCompare(b.ime, "hr"),
      );

    return uGrupi.length > 0 ? [{ naziv: g.naziv, clanovi: uGrupi }] : [];
  });
}

/** Zadnja odigrana i prva sljedeća (neotkazana) utakmica natjecanja kategorije. */
export function zadnjaISljedeca(utakmice: Match[], natjecanja: Set<number>): { zadnja: Match | null; sljedeca: Match | null } {
  const svoje = utakmice
    .filter((m) => m.competition?.id != null && natjecanja.has(m.competition.id) && m.kickoffAtUtcMs != null)
    .sort((a, b) => a.kickoffAtUtcMs! - b.kickoffAtUtcMs!);

  return {
    zadnja: svoje.filter(isFinished).at(-1) ?? null,
    sljedeca: svoje.find((m) => !isFinished(m) && !isCalledOff(m)) ?? null,
  };
}

/**
 * `SportsTeam` kategorije, vezan na `SportsOrganization` iz layouta. Igrač s
 * profilom nosi URL profila; igrač samo iz CMS-a bez `personId` samo ime.
 */
export function timJsonLd(p: {
  kategorija: Pick<KategorijaKadra, "naziv" | "slug">;
  grupe: GrupaKadra[];
  baseUrl: string;
  klub: string;
}): SportsTeamJsonLd {
  const putanja = putanjaKadra(p.kategorija);
  const athlete = p.grupe.flatMap((g) =>
    g.clanovi.map((c): PersonJsonLd => ({
      "@type": "Person",
      name: [c.ime, c.prezime].filter(Boolean).join(" "),
      ...(c.putanja ? { url: apsolutniUrl(p.baseUrl, c.putanja) } : {}),
    })),
  );

  return {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    "@id": apsolutniUrl(p.baseUrl, `${putanja}#tim`),
    name: p.kategorija.slug === "seniori" ? p.klub : `${p.klub}, ${p.kategorija.naziv.toLocaleLowerCase("hr")}`,
    sport: "Football",
    url: apsolutniUrl(p.baseUrl, putanja),
    parentOrganization: { "@id": apsolutniUrl(p.baseUrl, "/#organization") },
    ...(athlete.length > 0 ? { athlete } : {}),
  };
}
