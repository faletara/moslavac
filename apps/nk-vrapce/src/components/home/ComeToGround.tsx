import type { Facility, Match } from "@/types/hns";
import type { ScheduleBlock } from "@/lib/home";
import { competitionLabel, formatKickoff, formatMatchDay, zagrebDate } from "@/lib/format";

interface ComeToGroundProps {
  schedule: ScheduleBlock;
  venues: Map<number, Facility>;
  ourFacilityId: number | null;
}

const U_DAN = ["u nedjelju", "u ponedjeljak", "u utorak", "u srijedu", "u četvrtak", "u petak", "u subotu"];

/** "Limači 2017. u subotu u 12:00" (vikend) ili "… Sub, 12. 12. u 12:00". */
function homeMatchPhrase(match: Match, isWeekend: boolean): string | null {
  const kickoff = match.kickoffAtUtcMs;

  if (kickoff == null) return null;

  const category = competitionLabel(match.competition?.name ?? "").category;
  const day = isWeekend ? U_DAN[zagrebDate(kickoff).weekday] : formatMatchDay(kickoff);

  return `${category} ${day} u ${formatKickoff(kickoff)}`;
}

/**
 * Plava kartica uz tablicu. Popis domaćih utakmica slaže se iz istih podataka
 * kao raspored: samo utakmice na našem igralištu.
 */
export default function ComeToGround({ schedule, venues, ourFacilityId }: ComeToGroundProps) {
  const atHome =
    ourFacilityId == null
      ? []
      : schedule.matches.filter(
          (match) =>
            match.id != null &&
            match.liveStatus !== "PLAYED" &&
            venues.get(match.id)?.id === ourFacilityId,
        );

  const phrases = atHome.flatMap((match) => {
    const phrase = homeMatchPhrase(match, schedule.isWeekend);

    return phrase ? [phrase] : [];
  });

  const lead = schedule.isWeekend ? "Ovaj vikend na našem igralištu igraju" : "Sljedeće na našem igralištu igraju";

  return (
    <article className="ploha -mx-4 mt-12 px-4 pt-10 pb-9 tab:mx-0 tab:mt-14 tab:mr-[calc(var(--rub)*-1)] tab:pt-14 tab:pr-[calc(var(--rub)+24px)] tab:pb-12 tab:pl-10">
      <h2 className="tip-h2">
        Dođi na
        <br />
        Aleju Bologne
      </h2>
      <p className="mt-6 max-w-[36ch] text-base leading-[26px] font-bold tab:ml-14">
        {phrases.length > 0 && <>{lead}: {phrases.join(", ")}. </>}
        <a href="#kontakt" className="border-b-2 border-zuta hover:text-zuta">
          Kako do igrališta
        </a>
      </p>
    </article>
  );
}
