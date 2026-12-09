import "server-only";
import { cache } from "react";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { computeSeasonStats, type SeasonStats } from "@/lib/helpers/seasonStats";
import { getHnsTeamId, getSeniorCompetitionFilter } from "@/lib/hns/client";
import { fetchAllCompetitions, fetchCompetitionMatches } from "@/lib/hns/competitions";
import { fetchAllMatches, fetchMatchInfo } from "@/lib/hns/matches";
import { fetchPlayerPhotos } from "@/lib/hns/players";
import { fetchTeamStandings } from "@/lib/hns/standings";
import { fetchNewsPaginated } from "@/lib/payload/getNews";
import { fetchRoster } from "@/lib/payload/getRoster";
import type { Competition, Facility, Match, TeamRanking } from "@/types/hns";
import type { News } from "@/types/news";
import { competitionLabel } from "./format";
import { igraci, type Igrac } from "./momcad";
import { sekcije, type Sekcija } from "./sekcije";
import { kandidatiSezona, odaberiSezonu, oznakaSezone, polozaj, type Polozaj } from "./sezona";
import { fetchShop, type Shop } from "./shop";
import { uzrasti, type Uzrast } from "./skola";
import {
  odaberiRaspored,
  sljedecaSeniora,
  stanjeHeroja,
  zadnjaSeniora,
  type Raspored,
  type StanjeHeroja,
} from "./trenutak";

const NEWS_SHOWN = 4;

/** Igralište najavljene utakmice rijetko se mijenja. */
const IGRALISTE_TTL = 3600;
/** Utakmica u tijeku: rezultat i faza. */
const UZIVO_TTL = 30;

/** Sezona seniora koja se prikazuje: tekuća, ili prošla dok tekuća nema odigrano kolo. */
export interface PrikazSezone {
  /** "Treća NL Centar" */
  liga: string;
  /** "Sezona 2026./27." */
  oznaka: string;
  stats: SeasonStats;
  tablica: TeamRanking[];
  polozaj: Polozaj | null;
  /** Zadnje odigrano kolo (slobodno kolo ili odgoda znače da nije broj naših utakmica). */
  kolo: number;
}

export interface HomeData {
  ourTeamId: number;
  heroj: StanjeHeroja;
  /** Igralište najavljene utakmice heroja. */
  herojIgraliste: Facility | null;
  sezona: PrikazSezone | null;
  /** Kalendarska sezona danas (od kolovoza), za godišta škole. */
  /** Uzrasti škole s godištima tekuće sezone. */
  uzrasti: Uzrast[];
  raspored: Raspored | null;
  igraci: Igrac[];
  news: News[];
  shop: Shop | null;
}

export { sekcije, type Sekcija };

async function bezGreske<T>(opis: string, obecanje: Promise<T>, zamjena: T): Promise<T> {
  try {
    return await obecanje;
  } catch (error) {
    console.error(`${opis} nije dohvaćeno`, error);

    return zamjena;
  }
}

async function fetchVenue(match: Match, revalidate: number): Promise<Facility | null> {
  if (match.facility) return match.facility;
  if (match.id == null) return null;

  const info = await fetchMatchInfo({ matchId: match.id, revalidate });

  return info?.facility ?? null;
}

function dedupe(matches: Match[]): Match[] {
  const seen = new Set<number>();

  return matches.filter((m) => {
    if (m.id == null || seen.has(m.id)) return false;
    seen.add(m.id);

    return true;
  });
}

/**
 * Utakmica seniora koja je trebala početi: popis utakmica kasni do minute, pa
 * se rezultat, status i faza čitaju iz detalja utakmice (30 s).
 */
async function osvjeziPocetu(matches: Match[], nowMs: number): Promise<Match[]> {
  const pocela = sljedecaSeniora(matches, nowMs);

  if (pocela?.id == null || (pocela.kickoffAtUtcMs ?? Infinity) > nowMs) return matches;

  const svjeza = await fetchMatchInfo({ matchId: pocela.id, revalidate: UZIVO_TTL });

  if (!svjeza) return matches;

  const { score, liveStatus, minute, currentMinute, currentPhase } = svjeza;
  const facility = svjeza.facility ?? pocela.facility;

  return matches.map((m) =>
    m.id === pocela.id ? { ...m, score, liveStatus, minute, currentMinute, currentPhase, facility } : m,
  );
}

async function prikazSezone(
  natjecanja: Competition[],
  filter: string | null,
  ourTeamId: number,
  revalidate?: number,
): Promise<PrikazSezone | null> {
  // Dvije najnovije sezone: nova se prikazuje od prvog odigranog kola, do tada prošla.
  const kandidati = await Promise.all(
    kandidatiSezona(natjecanja, filter)
      .slice(0, 2)
      .map(async (k) => {
        const stats = computeSeasonStats(
          await fetchCompetitionMatches({ competitionId: k.natjecanje.id, revalidate }),
          ourTeamId,
        );

        return { ...k, stats, odigrano: stats.played };
      }),
  );
  const odabrana = odaberiSezonu(kandidati);

  if (!odabrana) return null;

  const tablica = await fetchTeamStandings({ competitionId: odabrana.natjecanje.id, revalidate });

  return {
    liga: competitionLabel(odabrana.natjecanje.name).competition,
    oznaka: oznakaSezone(odabrana.pocetak),
    stats: odabrana.stats,
    tablica,
    polozaj: polozaj(tablica, ourTeamId),
    kolo: odabrana.stats.matches.reduce((max, m) => Math.max(max, m.round ?? 0), 0) || odabrana.stats.played,
  };
}

/**
 * Podaci zajednički početnoj i navigaciji. `revalidate` nadjačava zadane TTL-ove
 * fetchera; bez njega vrijede zadani (utakmice 60 s, tablica 180 s).
 */
async function ucitajOsnovu(revalidate?: number) {
  const teamId = await bezGreske("HNS id kluba", getHnsTeamId(), "");
  const ourTeamId = Number(teamId);

  const [sveUtakmice, svaNatjecanja, filter, news, shop, roster] = await Promise.all([
    teamId ? fetchAllMatches({ revalidate }) : Promise.resolve([]),
    teamId ? fetchAllCompetitions({ revalidate }) : Promise.resolve([]),
    bezGreske("Filtar lige seniora", getSeniorCompetitionFilter(), null),
    bezGreske("Novosti", fetchNewsPaginated({ page: 1, size: NEWS_SHOWN }).then((n) => n.content), []),
    fetchShop(revalidate),
    bezGreske("Momčad iz CMS-a", fetchRoster(), []),
  ]);

  return { teamId, ourTeamId, sveUtakmice: dedupe(sveUtakmice), svaNatjecanja, filter, news, shop, roster };
}

/** Popis svih natjecanja nosi i prošlu sezonu; ona iz utakmica su rezerva ako popis zakaže. */
function svaNatjecanjaS(svaNatjecanja: Competition[], utakmice: Match[]): Competition[] {
  return [...svaNatjecanja, ...utakmice.flatMap((m) => (m.competition ? [m.competition] : []))];
}

async function ucitaj(): Promise<HomeData> {
  const nowMs = Date.now();
  const { teamId, ourTeamId, sveUtakmice, svaNatjecanja, filter, news, shop, roster } = await ucitajOsnovu();

  const utakmice = await osvjeziPocetu(sveUtakmice, nowMs);
  const heroj = stanjeHeroja({
    zadnja: zadnjaSeniora(utakmice),
    sljedeca: sljedecaSeniora(utakmice, nowMs),
    nowMs,
  });
  const najava = heroj.vrsta === "sljedeca" ? heroj.utakmica : null;
  const natjecanja = svaNatjecanjaS(svaNatjecanja, utakmice);

  const [herojIgraliste, sezona, hnsFotke] = await Promise.all([
    najava ? fetchVenue(najava, IGRALISTE_TTL) : Promise.resolve(null),
    teamId ? prikazSezone(natjecanja, filter, ourTeamId) : Promise.resolve(null),
    bezGreske("Fotke igrača", fetchPlayerPhotos({ personIds: roster.map((r) => r.personId) }), {}),
  ]);

  return {
    ourTeamId,
    heroj,
    herojIgraliste,
    sezona,
    uzrasti: uzrasti(nowMs),
    raspored: odaberiRaspored(utakmice, nowMs),
    igraci: igraci(roster, hnsFotke),
    news,
    shop,
  };
}

/** Podaci početne, jednom po zahtjevu (metapodaci i stranica). */
export const getHomeData = cache(ucitaj);

/**
 * Sekcije za navigaciju u root layoutu. Layout dijeli rok renderiranja sa svim
 * rutama, a Next uzima najkraći rok na ruti, pa ovdje svi pozivi traju dan:
 * kratki TTL početne vratio bi statične stranice (utakmice) na renderiranje
 * svakih 30–60 s (ADR 0003). Navigacija zato kasni za početnom do jednog dana.
 */
export const getNavSekcije = cache(async (): Promise<Sekcija[]> => {
  const nowMs = Date.now();
  const { teamId, ourTeamId, sveUtakmice, svaNatjecanja, filter, news, shop, roster } = await ucitajOsnovu(ONE_DAY_TTL);

  const sezona = teamId
    ? await prikazSezone(svaNatjecanjaS(svaNatjecanja, sveUtakmice), filter, ourTeamId, ONE_DAY_TTL)
    : null;

  return [
    ...sekcije({ sezona, raspored: odaberiRaspored(sveUtakmice, nowMs), igraci: igraci(roster), news, shop }),
  ];
});
