import type { Facility, Match } from "@/types/hns";
import type { ScheduleBlock } from "@/lib/home";
import MatchRow from "./MatchRow";
import SectionHead from "./SectionHead";

interface ScheduleProps {
  lastSenior: Match | null;
  nextSenior: Match | null;
  schedule: ScheduleBlock;
  venues: Map<number, Facility>;
  ourTeamId: number;
}

function Podnaslov({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-7 border-b-2 border-plava pb-2.5 text-[13px] leading-[18px] font-bold tracking-[.05em] uppercase">
      {children}
    </p>
  );
}

/** Zadnji rezultat i sljedeća utakmica seniora, pa utakmice svih momčadi. */
export default function Schedule({
  lastSenior,
  nextSenior,
  schedule,
  venues,
  ourTeamId,
}: ScheduleProps) {
  const venueOf = (match: Match) => (match.id != null ? (venues.get(match.id) ?? null) : null);

  return (
    <section className="mt-20 tab:mt-[120px]" id="utakmice" aria-labelledby="utakmice-naslov">
      <SectionHead
        label="Utakmice"
        title="Rezultati i raspored"
        titleId="utakmice-naslov"
        inColumn
      />

      {lastSenior && (
        <>
          <Podnaslov>Zadnji rezultat seniora</Podnaslov>
          <div className="mt-8">
            <MatchRow as="div" match={lastSenior} venue={venueOf(lastSenior)} ourTeamId={ourTeamId} />
          </div>
        </>
      )}

      <Podnaslov>Sljedeća utakmica seniora</Podnaslov>
      {nextSenior ? (
        <div className="mt-8">
          <MatchRow as="div" match={nextSenior} venue={venueOf(nextSenior)} ourTeamId={ourTeamId} />
        </div>
      ) : (
        <p className="mt-[18px] text-sm leading-5 font-medium">Raspored još nije objavljen.</p>
      )}

      {schedule.matches.length > 0 && (
        <>
          <Podnaslov>{schedule.title}</Podnaslov>
          <ol className="mt-8">
            {schedule.matches.map((match) => (
              <MatchRow key={match.id} match={match} venue={venueOf(match)} ourTeamId={ourTeamId} />
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
