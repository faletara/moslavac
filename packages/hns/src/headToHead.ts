import "server-only";
import type {
  HeadToHead,
  HeadToHeadSummary,
  HnsMatch,
  Match,
  MatchOutcome,
  MatchSide,
} from "@/types/hns";
import { adaptMatch } from "./adapters";
import { getHnsTeamId } from "./client";
import { hnsPagedListResult } from "./fetchResource";
import type { HnsCacheOptions } from "./fetchResource";
import { isFinished } from "./matchStatus";

const H2H_TTL = 3600;

const H2H_PAGE_SIZE = 100;

function ourSide(match: Match, ourTeamId: number): MatchSide | null {
  if (match.homeTeam?.id === ourTeamId) return "home";

  if (match.awayTeam?.id === ourTeamId) return "away";

  return null;
}

function goals(match: Match, side: MatchSide): { for: number; against: number } | null {
  const own = match.score[side].current;
  const other = match.score[side === "home" ? "away" : "home"].current;

  return own == null || other == null ? null : { for: own, against: other };
}

function outcome({ for: f, against: a }: { for: number; against: number }): MatchOutcome {
  return f > a ? "W" : f < a ? "L" : "D";
}

/** HNS H2H nema `team`, pa se strana i ishod računaju prema našem klubu. */
function fromOurPerspective(match: Match, ourTeamId: number): Match {
  const side = ourSide(match, ourTeamId);
  const score = side ? goals(match, side) : null;

  return {
    ...match,
    teamSide: side ?? match.teamSide,
    teamResult: isFinished(match) && score ? outcome(score) : match.teamResult,
  };
}

function summarize(matches: Match[]): HeadToHeadSummary {
  const summary: HeadToHeadSummary = {
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
  };

  for (const match of matches) {
    const score = match.teamSide && isFinished(match) ? goals(match, match.teamSide) : null;

    if (!score) continue;

    summary.played++;
    summary.goalsFor += score.for;
    summary.goalsAgainst += score.against;
    const result = outcome(score);

    if (result === "W") summary.wins++;
    else if (result === "D") summary.draws++;
    else summary.losses++;
  }

  return summary;
}

/**
 * Međusobne utakmice iz HNS H2H za utakmicu `matchId`, sa zbrojem odigranih.
 * H2H je po dobnoj kategoriji utakmice. `ok: false` znači da dohvat nije uspio,
 * što nije isto što i protivnik bez povijesti.
 */
export async function fetchHeadToHeadResult(
  params: { matchId: number } & HnsCacheOptions,
): Promise<{ headToHead: HeadToHead; ok: boolean }> {
  const [{ data, ok }, teamId] = await Promise.all([
    hnsPagedListResult<HnsMatch>({
      path: () => `/api/live/match/${params.matchId}/h2h/2`,
      tag: `match-${params.matchId}-h2h`,
      revalidate: params.revalidate ?? H2H_TTL,
      pageSize: H2H_PAGE_SIZE,
    }),
    getHnsTeamId(),
  ]);

  const seen = new Set<number>();
  const matches: Match[] = [];

  for (const raw of data) {
    const match = fromOurPerspective(adaptMatch(raw), Number(teamId));

    if (match.id != null && seen.has(match.id)) continue;

    if (match.id != null) seen.add(match.id);
    matches.push(match);
  }

  return { headToHead: { matches, summary: summarize(matches) }, ok };
}
