import type { Facility, Match } from "@/types/hns";
import { calledOffLabel, isFinished } from "@/lib/hns/matchStatus";
import {
  competitionLabel,
  formatKickoff,
  formatMatchDay,
  formatRound,
  shortTeamName,
} from "@/lib/format";
import Crest from "./Crest";

interface MatchRowProps {
  match: Match;
  venue: Facility | null;
  ourTeamId: number;
  as?: "div" | "li";
}

/**
 * Red utakmice: uzrast, liga, kolo, datum i mjesto lijevo, grbovi i rezultat
 * (ili kosa crta za utakmicu koja tek slijedi) desno. Mjesto stoji točno kako
 * ga daje HNS.
 */
export default function MatchRow({ match, venue, ourTeamId, as: Tag = "li" }: MatchRowProps) {
  const label = competitionLabel(match.competition?.name ?? "");
  const round = formatRound(match.round);
  const played = isFinished(match);
  const calledOff = calledOffLabel(match);
  const kickoff = match.kickoffAtUtcMs;
  const when =
    kickoff == null
      ? null
      : played
        ? formatMatchDay(kickoff)
        : `${formatMatchDay(kickoff)} | ${formatKickoff(kickoff)}`;

  return (
    <Tag className="grid grid-cols-1 items-center gap-3.5 border-b-2 border-crta pt-[18px] pb-[18px] tab:grid-cols-[1fr_2fr] tab:gap-4 tab:py-[22px] desk:grid-cols-[158px_1fr] desk:pr-[100px]">
      <p className="text-[13px] leading-[18px]">
        <b className="block text-sm font-bold">{label.category}</b>
        {[label.competition, round].filter(Boolean).join(", ")}
        {when && (
          <>
            <br />
            {when}
          </>
        )}
        {calledOff && (
          <>
            <br />
            <b className="font-bold">{calledOff}</b>
          </>
        )}
        {venue?.name && (
          <>
            <br />
            {venue.name}
          </>
        )}
      </p>
      <div
        className={`grid items-end text-center ${
          played
            ? "grid-cols-[1fr_72px_1fr] desk:grid-cols-[1fr_96px_1fr]"
            : "grid-cols-[1fr_20px_1fr] tab:grid-cols-[1fr_24px_1fr]"
        }`}
      >
        <Team team={match.homeTeam} ourTeamId={ourTeamId} />
        {played ? (
          <span className="self-center text-[34px] leading-none font-bold whitespace-nowrap italic desk:text-[40px]">
            {match.score.home.current ?? "–"}
            <span aria-hidden="true">:</span>
            <span className="sr-only"> prema </span>
            {match.score.away.current ?? "–"}
          </span>
        ) : (
          <span aria-hidden="true" className="-skew-x-[14deg] self-center text-[34px] leading-none font-normal">
            \
          </span>
        )}
        <Team team={match.awayTeam} ourTeamId={ourTeamId} />
      </div>
    </Tag>
  );
}

function Team({ team, ourTeamId }: { team: Match["homeTeam"]; ourTeamId: number }) {
  return (
    <span className="flex flex-col items-center gap-2.5 text-[15px] leading-5 font-bold uppercase">
      <Crest team={team} ourTeamId={ourTeamId} size={48} className="size-12" />
      {team ? shortTeamName(team.name) : "?"}
    </span>
  );
}
