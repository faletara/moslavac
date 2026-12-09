import "server-only";
import type {
  HnsMatch,
  HnsPaginatedResultsTeamPlayer,
  HnsPlayerCompetitionStats,
  HnsTeamPlayer,
  Player,
  PlayerAppearance,
  PlayerCompetitionRecord,
  PlayerCompetitionStats,
  PlayerSearchResult,
} from "@/types/hns";
import {
  adaptPlayer,
  adaptPlayerAppearance,
  adaptPlayerCompetitionRecord,
  adaptPlayerCompetitionStats,
  adaptPlayerSearchResult,
} from "./adapters";
import {
  hnsList,
  hnsListResult,
  hnsPagedListResult,
  hnsResource,
} from "./fetchResource";
import type { HnsCacheOptions } from "./fetchResource";

const PLAYER_TTL = 3600;

export async function fetchPlayerDetails(
  params: { personId: string } & HnsCacheOptions,
): Promise<Player | null> {
  if (!params.personId) return null;

  const player = await hnsResource<HnsTeamPlayer>({
    path: () => `/api/live/player/${params.personId}`,
    tag: `player-${params.personId}`,
    revalidate: params.revalidate ?? PLAYER_TTL,
  });

  return adaptPlayer(player);
}

/**
 * Fotografije igrača iz Cometa, po `personId`. HNS nema endpoint za sastav
 * momčadi, pa se ide igrač po igrač — pozivi su keširani (`PLAYER_TTL`) i idu
 * paralelno. Igrači bez fotke se izostavljaju iz mape.
 */
export async function fetchPlayerPhotos(
  params: { personIds: number[] } & HnsCacheOptions,
): Promise<Record<number, string>> {
  const unique = [
    ...new Set(params.personIds.filter((id) => Number.isFinite(id))),
  ];

  if (unique.length === 0) return {};

  const entries = await Promise.all(
    unique.map(async (personId) => {
      const player = await fetchPlayerDetails({
        personId: String(personId),
        revalidate: params.revalidate,
      });

      return [personId, player?.picture ?? null] as const;
    }),
  );

  return Object.fromEntries(
    entries.filter((entry): entry is readonly [number, string] =>
      Boolean(entry[1]),
    ),
  );
}

export async function fetchPlayerStats(
  params: { personId: string; competitionId: number } & HnsCacheOptions,
): Promise<PlayerCompetitionStats | null> {
  if (!params.personId || params.competitionId == null) return null;

  const stats = await hnsList<HnsPlayerCompetitionStats>({
    path: (teamId) => `/api/live/player/${params.personId}/stats/${teamId}`,
    tag: `player-${params.personId}-stats-${params.competitionId}`,
    revalidate: params.revalidate ?? PLAYER_TTL,
  });

  const stat =
    stats.find(
      (s) =>
        s.competition != null &&
        String(s.competition.id) === String(params.competitionId),
    ) ?? null;

  return stat ? adaptPlayerCompetitionStats(stat) : null;
}

/**
 * Igračeva statistika u svim natjecanjima za naš klub, svih sezona i
 * kategorija, jedan zapis po natjecanju. Natjecanja se uparuju po
 * `competition.id`: naziv se razlikuje od onog u listi natjecanja.
 * `ok: false` znači da dohvat nije uspio.
 */
export async function fetchPlayerCompetitionRecordsResult(
  params: { personId: number } & HnsCacheOptions,
): Promise<{ records: PlayerCompetitionRecord[]; ok: boolean }> {
  const { data, ok } = await hnsListResult<HnsPlayerCompetitionStats>({
    path: (teamId) => `/api/live/player/${params.personId}/stats/${teamId}`,
    tag: `player-${params.personId}-stats`,
    revalidate: params.revalidate ?? PLAYER_TTL,
  });

  return { records: data.map(adaptPlayerCompetitionRecord), ok };
}

const APPEARANCES_PAGE_SIZE = 100;

/**
 * Svi nastupi igrača za naš klub, najnoviji prvi, kroz sve stranice od prve.
 * `ok: false` znači da dohvat nije uspio.
 */
export async function fetchPlayerAppearancesResult(
  params: { personId: number } & HnsCacheOptions,
): Promise<{ appearances: PlayerAppearance[]; ok: boolean }> {
  const { data, ok } = await hnsPagedListResult<HnsMatch>({
    path: (teamId) => `/api/live/player/${params.personId}/matches/paginated/${teamId}`,
    tag: `player-${params.personId}-matches`,
    revalidate: params.revalidate ?? PLAYER_TTL,
    pageSize: APPEARANCES_PAGE_SIZE,
  });

  return { appearances: data.map(adaptPlayerAppearance), ok };
}

export async function searchPlayers(
  params: { keyword: string } & HnsCacheOptions,
): Promise<PlayerSearchResult[]> {
  const keyword = params.keyword.trim();

  if (!keyword) return [];

  const result = await hnsResource<HnsPaginatedResultsTeamPlayer>({
    path: () =>
      `/api/live/player/search?keyword=${encodeURIComponent(keyword)}&page=0&pageSize=100`,
    revalidate: params.revalidate ?? PLAYER_TTL,
  });

  return (
    result?.result
      ?.map((player) => adaptPlayerSearchResult(player))
      .filter((player): player is PlayerSearchResult => player !== null) ?? []
  );
}
