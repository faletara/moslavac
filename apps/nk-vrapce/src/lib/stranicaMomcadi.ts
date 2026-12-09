import "server-only";
import { cache } from "react";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { getHnsTeamId } from "@/lib/hns/client";
import { getCometImageUrl } from "@/lib/hns/imageUrl";
import { isFinished } from "@/lib/hns/matchStatus";
import { fetchMatchLineups } from "@/lib/hns/matches";
import { fetchPlayerCompetitionRecordsResult, fetchPlayerDetails } from "@/lib/hns/players";
import { fetchRoster } from "@/lib/payload/getRoster";
import type { Match } from "@/types/hns";
import type { RosterEntry } from "@/types/roster";
import {
  brojkeKategorije,
  kategorijeKadra,
  spojiKadar,
  zadnjaISljedeca,
  type BrojkeKadra,
  type GrupaKadra,
  type KategorijaKadra,
  type NastupUPostavi,
} from "./kadar";
import { aktivnaSezonaKluba, natjecanjaSezone } from "./stranicaNatjecanja";
import { utakmiceSezone } from "./stranicaUtakmice";

/**
 * Rok keša HNS poziva stranica momčadi i igrača, isti kao njihov `revalidate`
 * (ADR 0003): zadani TTL fetchera bi vratio renderiranje svakih nekoliko minuta.
 */
export const PAGE_TTL = ONE_DAY_TTL;

/** HNS nema sastav momčadi, pa se ide utakmica po utakmica i igrač po igrač; najviše toliko poziva odjednom. */
const ODJEDNOM = 8;

async function uSerijama<T, R>(stavke: T[], fn: (s: T) => Promise<R>): Promise<R[]> {
  const rezultati: R[] = [];

  for (let i = 0; i < stavke.length; i += ODJEDNOM) {
    rezultati.push(...(await Promise.all(stavke.slice(i, i + ODJEDNOM).map(fn))));
  }

  return rezultati;
}

export const kategorijeSezone = cache(async (): Promise<KategorijaKadra[]> => kategorijeKadra(await natjecanjaSezone()));

/**
 * Kadar iz CMS-a. Kad CMS zakaže, kadar ostaje samo iz HNS-a (tko je
 * nastupio): greška se zapiše, a ne prikaže kao prazan kadar.
 */
export const rosterKluba = cache(async (): Promise<RosterEntry[]> => {
  try {
    return await fetchRoster({ throwOnError: true });
  } catch (e) {
    console.error("momčad: CMS roster nije dohvaćen, kadar ostaje samo iz HNS-a", e);

    return [];
  }
});

/** Ime i fotka iz HNS detalja igrača; `null` kad igrač ne postoji ili dohvat ne uspije. */
export const osobaHns = cache(async (personId: number): Promise<{ ime: string; fotka: string | null } | null> => {
  const p = await fetchPlayerDetails({ personId: String(personId), revalidate: PAGE_TTL });
  const ime = p?.name.trim();

  return ime ? { ime, fotka: p?.picture ? getCometImageUrl(p.picture) : null } : null;
});

export const zapisiIgraca = cache((personId: number) => fetchPlayerCompetitionRecordsResult({ personId, revalidate: PAGE_TTL }));

/** Naši igrači iz postava odigranih utakmica aktivne sezone, svih kategorija. */
const postaveSezone = cache(async (): Promise<{ m: Match; igraci: NastupUPostavi[] }[]> => {
  const [utakmice, teamId] = await Promise.all([utakmiceSezone(), getHnsTeamId()]);
  const nas = Number(teamId);
  const odigrane = utakmice.filter((m) => m.id != null && isFinished(m) && m.kickoffAtUtcMs != null);

  return uSerijama(odigrane, async (m) => {
    const postave = await fetchMatchLineups({ matchId: m.id!, revalidate: PAGE_TTL });
    const strana = m.homeTeam?.id === nas ? postave?.home : m.awayTeam?.id === nas ? postave?.away : null;
    const igraci = (strana?.players ?? []).flatMap((p): NastupUPostavi[] =>
      p.personId != null && p.name.trim()
        ? [{ personId: p.personId, ime: p.name.trim(), broj: p.shirtNumber, vratar: p.position === "G", kickoffMs: m.kickoffAtUtcMs! }]
        : [],
    );

    return { m, igraci };
  });
});

export interface PodaciKadra {
  kategorija: KategorijaKadra;
  grupe: GrupaKadra[];
  /** Ima li kategorija ijednu odigranu utakmicu u aktivnoj sezoni. */
  odigrano: boolean;
  sezona: number | null;
  zadnja: Match | null;
  sljedeca: Match | null;
  ourTeamId: number;
}

export const kadarKategorije = cache(async (kategorija: KategorijaKadra): Promise<PodaciKadra> => {
  const ids = new Set(kategorija.natjecanja.map((n) => n.id));
  const [postave, utakmice, sezona, teamId, roster] = await Promise.all([
    postaveSezone(),
    utakmiceSezone(),
    aktivnaSezonaKluba(),
    getHnsTeamId(),
    kategorija.slug === "seniori" ? rosterKluba() : Promise.resolve([]),
  ]);
  const svoje = postave.filter((p) => p.m.competition?.id != null && ids.has(p.m.competition.id));
  const nastupi = svoje.flatMap((p) => p.igraci);
  const personIds = [...new Set([...nastupi.map((n) => n.personId), ...roster.filter((r) => r.personId > 0).map((r) => r.personId)])];
  const podaci = await uSerijama(personIds, async (personId) => {
    const [zapisi, osoba] = await Promise.all([zapisiIgraca(personId), osobaHns(personId)]);

    return { personId, brojke: zapisi.ok ? brojkeKategorije(zapisi.records, kategorija.natjecanja) : null, osoba };
  });
  const brojke = new Map<number, BrojkeKadra>();
  const osobe: Record<number, { ime: string; fotka: string | null }> = {};

  for (const p of podaci) {
    if (p.brojke) brojke.set(p.personId, p.brojke);
    if (p.osoba) osobe[p.personId] = p.osoba;
  }

  return {
    kategorija,
    grupe: spojiKadar({ postave: nastupi, brojke, roster, osobe }),
    odigrano: svoje.length > 0,
    sezona,
    ...zadnjaISljedeca(utakmice, ids),
    ourTeamId: Number(teamId),
  };
});

/**
 * Profili igrača iz kadrova aktivne sezone (kanonske putanje), za statične
 * stranice; `nastupio` odvaja one koji idu u sitemap od igrača samo iz CMS-a.
 */
export const profiliSezone = cache(async (): Promise<{ putanja: string; nastupio: boolean }[]> => {
  const kadrovi = await Promise.all((await kategorijeSezone()).map(kadarKategorije));
  const poPutanji = new Map<string, boolean>();

  for (const c of kadrovi.flatMap((k) => k.grupe.flatMap((g) => g.clanovi))) {
    if (c.putanja) poPutanji.set(c.putanja, (poPutanji.get(c.putanja) ?? false) || !c.samoCms);
  }

  return [...poPutanji].map(([putanja, nastupio]) => ({ putanja, nastupio }));
});
