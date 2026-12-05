import type { MatchOutcome, TeamRanking } from "@/types/hns";
import { shortTeamName } from "@/lib/format";
import Crest from "./Crest";
import SectionHead from "./SectionHead";

interface StandingsProps {
  rows: TeamRanking[];
  ourTeamId: number;
}

const FORMA: Record<MatchOutcome, { slovo: string; className: string }> = {
  W: { slovo: "P", className: "bg-plava text-bijela" },
  D: { slovo: "N", className: "bg-neodluceno text-bijela" },
  L: { slovo: "I", className: "bg-bijela text-plava shadow-[inset_0_0_0_2px_var(--color-plava)]" },
};

/** Vrh tablice Treće NL Centar s označenim Vrapčem. */
export default function Standings({ rows, ourTeamId }: StandingsProps) {
  if (rows.length === 0) return null;

  const th = "pb-2.5 text-xs leading-4 font-bold tracking-[.04em] uppercase border-b-2 border-crta";

  return (
    <section className="mt-20 tab:mt-[120px]" id="tablica" aria-labelledby="tablica-naslov">
      <SectionHead label="Seniori" title="Treća NL Centar" titleId="tablica-naslov" />
      <table className="mt-8 w-full border-collapse text-[15px] leading-5 tabular-nums">
        <caption className="hidden caption-bottom pt-3.5 text-left text-sm leading-5 font-medium desk:table-caption">
          Zadnjih pet: P pobjeda, N neriješeno, I poraz, najnovija prva slijeva.
        </caption>
        <thead>
          <tr>
            <th className={`${th} text-right`}>
              <span className="sr-only">Mjesto</span>
            </th>
            <th className={`${th} text-left`}>Klub</th>
            <th className={`${th} text-right`}>Ut.</th>
            <th className={`${th} hidden text-right desk:table-cell`}>Zadnjih 5</th>
            <th className={`${th} text-right`}>Gol.</th>
            <th className={`${th} text-right`}>Bod.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const mi = row.highlight || row.team?.id === ourTeamId;
            const td = `border-b-2 border-crta py-3 ${mi ? "ploha" : ""}`;

            return (
              <tr key={row.team?.id ?? row.position}>
                <td className={`${td} w-9 text-left font-bold ${mi ? "pl-2.5" : ""}`}>
                  {row.position != null ? `${row.position}.` : ""}
                </td>
                <td className={`${td} text-left`}>
                  <span className="flex items-center gap-2 text-[13px] font-bold uppercase tab:gap-3 tab:text-sm">
                    <Crest team={row.team} ourTeamId={ourTeamId} size={28} className="size-7" />
                    {row.team ? shortTeamName(row.team.name) : ""}
                    {mi && <span className="sr-only"> (naš klub)</span>}
                  </span>
                </td>
                <td className={`${td} text-right`}>{row.played}</td>
                <td className={`${td} hidden text-right desk:table-cell`}>
                  <span className="inline-flex gap-[3px]">
                    {row.form.map((outcome, index) => (
                      <i
                        key={index}
                        className={`inline-grid size-5 place-items-center text-[11px] leading-none font-bold not-italic ${FORMA[outcome].className} ${mi ? "outline outline-1 outline-bijela" : ""}`}
                      >
                        {FORMA[outcome].slovo}
                      </i>
                    ))}
                  </span>
                </td>
                <td className={`${td} text-right`}>
                  {row.goalsFor}:{row.goalsAgainst}
                </td>
                <td className={`${td} w-14 text-right font-extrabold ${mi ? "pr-2.5" : ""}`}>
                  {row.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
