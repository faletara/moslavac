import type { Match, MatchOutcome, Team } from "@/types/hns";

/** Odigrana utakmica gledana iz kuta jedne momčadi. */
export interface TeamMatch {
  match: Match;
  /** Kolo kao broj kad ga HNS daje kao broj ("13"), inače `null`. */
  round: number | null;
  isHome: boolean;
  opponent: Team | null;
  goalsFor: number;
  goalsAgainst: number;
  outcome: MatchOutcome;
}

export interface Tally {
  played: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface SeasonStats extends Tally {
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  /** Sve odigrane utakmice, od najstarije prema najnovijoj. */
  matches: TeamMatch[];
  home: Tally;
  away: Tally;
  /** Najnovija odigrana utakmica. */
  last: TeamMatch | null;
  /** Najveća gol-razlika u pobjedi; kod jednake razlike više zabijenih, pa ranija. */
  biggestWin: TeamMatch | null;
}

const POINTS: { [K in MatchOutcome]: number } = { W: 3, D: 1, L: 0 };

function isPlayed(match: Match): boolean {
  return (
    match.liveStatus === "PLAYED" &&
    match.score.home.current != null &&
    match.score.away.current != null
  );
}

function toTeamMatch(match: Match, teamId: number): TeamMatch | null {
  const isHome = match.homeTeam?.id === teamId;
  const isAway = match.awayTeam?.id === teamId;

  if (!isHome && !isAway) return null;

  const home = match.score.home.current ?? 0;
  const away = match.score.away.current ?? 0;
  const goalsFor = isHome ? home : away;
  const goalsAgainst = isHome ? away : home;
  const round = match.round != null && /^\d+$/.test(match.round) ? Number(match.round) : null;

  return {
    match,
    round,
    isHome,
    opponent: isHome ? match.awayTeam : match.homeTeam,
    goalsFor,
    goalsAgainst,
    outcome: goalsFor > goalsAgainst ? "W" : goalsFor < goalsAgainst ? "L" : "D",
  };
}

function tally(matches: TeamMatch[]): Tally {
  return {
    played: matches.length,
    wins: matches.filter((m) => m.outcome === "W").length,
    draws: matches.filter((m) => m.outcome === "D").length,
    losses: matches.filter((m) => m.outcome === "L").length,
  };
}

function biggestWin(matches: TeamMatch[]): TeamMatch | null {
  let best: TeamMatch | null = null;

  for (const m of matches) {
    if (m.outcome !== "W") continue;

    const margin = m.goalsFor - m.goalsAgainst;
    const bestMargin = best ? best.goalsFor - best.goalsAgainst : -1;

    if (margin > bestMargin || (best && margin === bestMargin && m.goalsFor > best.goalsFor)) {
      best = m;
    }
  }

  return best;
}

/**
 * Statistika jedne momčadi u jednom natjecanju, izračunata iz odigranih
 * utakmica (ne iz tablice), pa zna i ono što tablica ne zna: doma i u
 * gostima, redoslijed forme i najveću pobjedu.
 * Utakmice koje nisu odigrane ili u kojima momčad ne igra se preskaču.
 */
export function computeSeasonStats(matches: Match[], teamId: number): SeasonStats {
  const played = matches
    .filter(isPlayed)
    .flatMap((m) => toTeamMatch(m, teamId) ?? [])
    .sort((a, b) => (a.match.kickoffAtUtcMs ?? 0) - (b.match.kickoffAtUtcMs ?? 0));

  const total = tally(played);

  return {
    ...total,
    goalsFor: played.reduce((sum, m) => sum + m.goalsFor, 0),
    goalsAgainst: played.reduce((sum, m) => sum + m.goalsAgainst, 0),
    points: played.reduce((sum, m) => sum + POINTS[m.outcome], 0),
    matches: played,
    home: tally(played.filter((m) => m.isHome)),
    away: tally(played.filter((m) => !m.isHome)),
    last: played.at(-1) ?? null,
    biggestWin: biggestWin(played),
  };
}
