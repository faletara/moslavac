import "server-only";
import { cache } from "react";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { fetchAllCompetitionMatches, fetchAllCompetitions } from "@/lib/hns/competitions";
import { getHnsTeamId } from "@/lib/hns/client";
import { fetchHeadToHeadResult } from "@/lib/hns/headToHead";
import {
  fetchAllMatches,
  fetchMatchEvents,
  fetchMatchInfo,
  fetchMatchLineups,
  fetchMatchReferees,
} from "@/lib/hns/matches";
import { fetchTeamStandings } from "@/lib/hns/standings";
import { fetchNewsByMatchId } from "@/lib/payload/getNews";
import type { HeadToHead, Lineups, Match, MatchEvent, MatchInfo, TeamRanking } from "@/types/hns";
import type { News } from "@/types/news";
import { rasporedStranice, type RasporedStranice } from "./raspored";
import { aktivnaSezona, natjecanjaSezone } from "./sezona";
import { medusobniIsteKategorije, stanjeUtakmice, susjedneUtakmice } from "./utakmica";

/**
 * Rok keša HNS poziva stranice utakmice, isti kao njezin `revalidate`. Next
 * uzima najkraći rok na stranici, pa bi zadani TTL fetchera (30 s) vratio
 * renderiranje svakih 30 s (ADR 0003).
 */
const PAGE_TTL = ONE_DAY_TTL;

function bezDuplikata(utakmice: Match[]): Match[] {
  const poId = new Map<number, Match>();

  for (const m of utakmice) {
    if (m.id != null && !poId.has(m.id)) poId.set(m.id, m);
  }

  return [...poId.values()];
}

/**
 * Sve naše utakmice aktivne sezone, svih kategorija. Popis utakmice kluba
 * nosi samo zadnjih i sljedećih 75, pa se cijela sezona čita po natjecanjima;
 * natjecanje koje zakaže preskače se, a popis kluba ostaje rezerva.
 */
async function ucitajUtakmiceSezone(): Promise<Match[]> {
  const [klupske, svaNatjecanja] = await Promise.all([
    fetchAllMatches({ revalidate: PAGE_TTL }),
    fetchAllCompetitions({ revalidate: PAGE_TTL }),
  ]);
  const pocetak = aktivnaSezona(klupske);

  if (pocetak == null) return bezDuplikata(klupske);

  const izUtakmica = klupske.flatMap((m) => (m.competition ? [m.competition] : []));
  const natjecanja = natjecanjaSezone([...svaNatjecanja, ...izUtakmica], klupske, pocetak);
  const poNatjecanju = await Promise.allSettled(
    natjecanja.map((c) => fetchAllCompetitionMatches({ competitionId: c.id, revalidate: PAGE_TTL })),
  );
  const sezona = poNatjecanju.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

  return bezDuplikata([...sezona, ...klupske.filter((m) => natjecanja.some((c) => c.id === m.competition?.id))]);
}

export const utakmiceSezone = cache(ucitajUtakmiceSezone);

export const utakmica = cache((matchId: number) => fetchMatchInfo({ matchId, revalidate: PAGE_TTL }));

export interface PodaciUtakmice {
  utakmica: Match;
  dogadaji: MatchEvent[];
  postave: Lineups | null;
  info: MatchInfo | null;
  tablica: TeamRanking[];
  prethodna: Match | null;
  sljedeca: Match | null;
  novost: News | null;
  /** Međusobni susreti iste kategorije, samo prije utakmice; `null` kad se ne dohvaćaju ili dohvat ne uspije. */
  h2h: HeadToHead | null;
}

async function h2hPrije(match: Match & { id: number }): Promise<HeadToHead | null> {
  const stanje = stanjeUtakmice(match);

  if (stanje !== "najava" && stanje !== "otkazana") return null;

  const [{ headToHead, ok }, teamId] = await Promise.all([
    fetchHeadToHeadResult({ matchId: match.id, revalidate: PAGE_TTL }),
    getHnsTeamId(),
  ]);

  return ok ? medusobniIsteKategorije(headToHead.matches, match, Number(teamId)) : null;
}

export async function podaciUtakmice(match: Match & { id: number }): Promise<PodaciUtakmice> {
  const competitionId = match.competition?.showStandings === false ? null : (match.competition?.id ?? null);

  const [dogadaji, postave, info, tablica, sezona, novost, h2h] = await Promise.all([
    fetchMatchEvents({ matchId: match.id, revalidate: PAGE_TTL }),
    fetchMatchLineups({ matchId: match.id, revalidate: PAGE_TTL }),
    fetchMatchReferees({ matchId: match.id, revalidate: PAGE_TTL }),
    competitionId != null ? fetchTeamStandings({ competitionId, revalidate: PAGE_TTL }) : Promise.resolve([]),
    utakmiceSezone(),
    fetchNewsByMatchId({ matchId: match.id }),
    h2hPrije(match),
  ]);

  return { utakmica: match, dogadaji, postave, info, tablica, ...susjedneUtakmice(sezona, match), novost, h2h };
}

/** Model `/utakmice` (bez kategorije) ili stranice kategorije, u trenutku renderiranja. */
export async function raspored(kategorija: string | null): Promise<RasporedStranice> {
  return rasporedStranice(await utakmiceSezone(), { kategorija, nowMs: Date.now() });
}
