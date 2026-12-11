import Link from "next/link";
import { calledOffLabel, isFinished } from "@/lib/hns/matchStatus";
import {
  competitionLabel,
  formatDanKratko,
  formatKickoff,
  imaSatnicu,
  shortTeamName,
} from "@/lib/format";
import type { Raspored as RasporedData } from "@/lib/trenutak";
import { putanjaUtakmice } from "@/lib/utakmica";
import type { Match } from "@/types/hns";
import Crest from "./Crest";

/** Oznaka uzrasta, s istim bojama kao u prototipu. */
function oznakaUzrasta(uzrast: string): string {
  const kljuc = uzrast.toLocaleLowerCase("hr").replace(/\s+/g, "-");

  return `oznaka oznaka--uzrast oznaka--${kljuc}`;
}

/**
 * Ploča polazaka na dubokoj plavoj: sve momčadi kluba, od limača do seniora.
 * Par stoji kao semafor (domaćin, rezultat ili crta, gost), pa se rezultati
 * poravnaju u stupac; svaki red vodi na stranicu utakmice. Naslov je uvijek
 * "Utakmice", jer popis može biti i raspored i rezultati.
 */
export default function Raspored({ raspored, ourTeamId }: { raspored: RasporedData; ourTeamId: number }) {
  return (
    <section className="vikend" id="raspored" aria-labelledby="raspored-naslov">
      <div className="omot">
        <header className="glava glava--tamno glava--sve">
          <h2 className="glava__naslov" id="raspored-naslov" data-p="naslov">
            Naše <em className="crtkano">utakmice</em>
          </h2>
          <Link className="vrpca__sve" href="/utakmice" prefetch={false} data-p="gore">
            Sve <span className="sr">utakmice</span> <span aria-hidden>→</span>
          </Link>
        </header>
        <ol className="utakmice" data-p="utakmice">
          {raspored.utakmice.map((m) => (
            <Red key={m.id} match={m} ourTeamId={ourTeamId} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function Red({ match, ourTeamId }: { match: Match; ourTeamId: number }) {
  const label = competitionLabel(match.competition?.name ?? "");
  const ms = match.kickoffAtUtcMs;
  const odigrano = isFinished(match);
  const otkazano = calledOffLabel(match);
  const liga = [label.competition, label.godiste && `godište ${label.godiste}`].filter(Boolean).join(" · ");
  const satnica = ms != null && imaSatnicu(ms);

  return (
    <li className="ut">
      <div className="ut__vrijeme">
        <span className={`ut__sat${satnica ? "" : " ut__sat--tbd"}`}>
          {satnica ? formatKickoff(ms) : "-"}
        </span>
        {ms != null && <span className="ut__dan">{formatDanKratko(ms)}</span>}
      </div>
      <div className="ut__uzrast">
        <span className={oznakaUzrasta(label.uzrast)}>{label.uzrast}</span>
        <span className="ut__liga">{liga}</span>
      </div>
      <div className="ut__par">
        <Klub team={match.homeTeam} ourTeamId={ourTeamId} doma />
        {odigrano ? (
          <span className="ut__rez">
            {match.score.home.current}
            <i>:</i>
            {match.score.away.current}
          </span>
        ) : otkazano ? (
          <span className="ut__otkazano">{otkazano}</span>
        ) : (
          <span className="ut__crta" aria-hidden>
            -
          </span>
        )}
        <Klub team={match.awayTeam} ourTeamId={ourTeamId} />
      </div>
      <Link className="ut__detalji" href={putanjaUtakmice(match)} prefetch={false}>
        Detalji
        <span className="sr">
          {" "}
          utakmice {match.homeTeam ? shortTeamName(match.homeTeam.name) : ""} - {match.awayTeam ? shortTeamName(match.awayTeam.name) : ""}
        </span>
        <span aria-hidden>→</span>
      </Link>
    </li>
  );
}

function Klub({ team, ourTeamId, doma = false }: { team: Match["homeTeam"]; ourTeamId: number; doma?: boolean }) {
  const mi = team?.id === ourTeamId;

  return (
    <span className={`ut__klub${mi ? " ut__klub--mi" : ""}${doma ? " ut__klub--doma" : ""}`}>
      <Crest team={team} ourTeamId={ourTeamId} size={40} />
      {team ? shortTeamName(team.name) : "?"}
    </span>
  );
}
