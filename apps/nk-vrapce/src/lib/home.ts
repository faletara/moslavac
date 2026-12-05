import "server-only";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { getHnsTeamId } from "@/lib/hns/client";
import {
  fetchAllMatches,
  fetchMatchEvents,
  fetchMatchInfo,
} from "@/lib/hns/matches";
import { isFinished } from "@/lib/hns/matchStatus";
import { fetchTeamStandings } from "@/lib/hns/standings";
import { fetchClubDetails } from "@/lib/hns/team";
import { fetchNewsPaginated } from "@/lib/payload/getNews";
import type { Facility, Match, MatchSide, TeamRanking } from "@/types/hns";
import type { News } from "@/types/news";
import { competitionLabel, weekendDayKeys, zagrebDayKey } from "./format";
import { fetchShop, type Shop } from "./shop";

/** Treća NL Centar, liga seniora. */
const SENIOR_LEAGUE_ID = 114608014;

const TABLE_ROWS = 6;

const NEXT_MATCHES_FALLBACK = 5;

/** Novosti u kojima se traži izvještaj sa zadnje utakmice seniora. */
const NEWS_WINDOW = 20;

/** Mjesto utakmice ne dolazi u popisu, pa se dohvaća po utakmici. */
const VENUE_TTL = 3600;

export interface ScheduleBlock {
  /** "Ovaj vikend" ili, kad vikend nema utakmica, "Sljedeće utakmice". */
  title: string;
  isWeekend: boolean;
  matches: Match[];
}

export interface HomeData {
  ourTeamId: number;
  ourFacilityId: number | null;
  lastSenior: Match | null;
  lastSeniorScorers: string[];
  lastSeniorReport: News | null;
  nextSenior: Match | null;
  schedule: ScheduleBlock;
  venues: Map<number, Facility>;
  standings: TeamRanking[];
  leadNews: News | null;
  moreNews: News[];
  shop: Shop | null;
}

function isSenior(match: Match): boolean {
  return competitionLabel(match.competition?.name ?? "").isSenior;
}

function ourSide(match: Match, ourTeamId: number): MatchSide | null {
  if (match.teamSide) return match.teamSide;
  if (match.homeTeam?.id === ourTeamId) return "home";
  if (match.awayTeam?.id === ourTeamId) return "away";

  return null;
}

function surname(name: string): string {
  return name.trim().split(/\s+/).at(-1) ?? name;
}

/** Naši strijelci s minutom: "Blagoev 52'", autogol protivnika s "(ag)". */
async function fetchScorers(match: Match, ourTeamId: number): Promise<string[]> {
  if (match.id == null) return [];

  const side = ourSide(match, ourTeamId);

  if (!side) return [];

  const events = await fetchMatchEvents({ matchId: match.id, revalidate: VENUE_TTL });

  return events.flatMap((event) => {
    if (!event.player?.name) return [];

    const minute = event.displayMinute ?? (event.minute != null ? `${event.minute}'` : "");

    if (event.kind === "goal" && event.side === side) {
      return [`${surname(event.player.name)} ${minute}`.trim()];
    }

    if (event.kind === "own-goal" && event.side != null && event.side !== side) {
      return [`${surname(event.player.name)} (ag) ${minute}`.trim()];
    }

    return [];
  });
}

async function fetchVenues(matches: Match[]): Promise<Map<number, Facility>> {
  const ids = [...new Set(matches.flatMap((m) => (m.id == null ? [] : [m.id])))];

  const infos = await Promise.all(
    ids.map((matchId) => fetchMatchInfo({ matchId, revalidate: VENUE_TTL })),
  );

  const venues = new Map<number, Facility>();

  infos.forEach((info, index) => {
    if (info?.facility) venues.set(ids[index], info.facility);
  });

  return venues;
}

function dedupe(matches: Match[]): Match[] {
  const seen = new Set<number>();

  return matches.filter((m) => {
    if (m.id == null || seen.has(m.id)) return false;
    seen.add(m.id);

    return true;
  });
}

function schedule(matches: Match[], upcoming: Match[], nowMs: number): ScheduleBlock {
  const weekend = new Set(weekendDayKeys(nowMs));
  const weekendMatches = matches
    .filter((m) => m.kickoffAtUtcMs != null && weekend.has(zagrebDayKey(m.kickoffAtUtcMs)))
    .sort((a, b) => (a.kickoffAtUtcMs ?? 0) - (b.kickoffAtUtcMs ?? 0));

  if (weekendMatches.length > 0) {
    return { title: "Ovaj vikend", isWeekend: true, matches: weekendMatches };
  }

  return {
    title: "Sljedeće utakmice",
    isWeekend: false,
    matches: upcoming.slice(0, NEXT_MATCHES_FALLBACK),
  };
}

export async function getHomeData(nowMs = Date.now()): Promise<HomeData> {
  const [teamId, allMatches, standings, news, shop, club] = await Promise.all([
    getHnsTeamId(),
    fetchAllMatches(),
    fetchTeamStandings({ competitionId: SENIOR_LEAGUE_ID }),
    fetchNewsPaginated({ page: 1, size: NEWS_WINDOW }),
    fetchShop(),
    fetchClubDetails({ revalidate: ONE_DAY_TTL }),
  ]);

  const ourTeamId = Number(teamId);
  const matches = dedupe(allMatches);

  const played = matches
    .filter((m) => isFinished(m) && m.kickoffAtUtcMs != null)
    .sort((a, b) => (b.kickoffAtUtcMs ?? 0) - (a.kickoffAtUtcMs ?? 0));

  const upcoming = matches
    .filter((m) => !isFinished(m) && m.kickoffAtUtcMs != null && m.kickoffAtUtcMs >= nowMs)
    .sort((a, b) => (a.kickoffAtUtcMs ?? 0) - (b.kickoffAtUtcMs ?? 0));

  const lastSenior = played.find(isSenior) ?? null;
  const nextSenior = upcoming.find(isSenior) ?? null;
  const scheduleBlock = schedule(matches, upcoming, nowMs);

  const [venues, lastSeniorScorers] = await Promise.all([
    fetchVenues([
      ...(lastSenior ? [lastSenior] : []),
      ...(nextSenior ? [nextSenior] : []),
      ...scheduleBlock.matches,
    ]),
    lastSenior ? fetchScorers(lastSenior, ourTeamId) : Promise.resolve([]),
  ]);

  const newsItems = news.content;
  const leadNews = newsItems.find((item) => item.thumbnailPath) ?? null;
  const moreNews = newsItems.filter((item) => item !== leadNews).slice(0, 3);

  const lastSeniorReport =
    lastSenior?.id != null
      ? (newsItems.find((item) => item.sourceMatchId === lastSenior.id) ?? null)
      : null;

  return {
    ourTeamId,
    ourFacilityId: club?.facility?.id ?? null,
    lastSenior,
    lastSeniorScorers,
    lastSeniorReport,
    nextSenior,
    schedule: scheduleBlock,
    venues,
    standings: standings.slice(0, TABLE_ROWS),
    leadNews,
    moreNews,
    shop,
  };
}
