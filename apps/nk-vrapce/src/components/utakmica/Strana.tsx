import Link from "next/link";
import Crest from "@/components/home/Crest";
import {
  formatDanKratko,
  formatKickoff,
  imaSatnicu,
  shortTeamName,
} from "@/lib/format";
import { isFinished } from "@/lib/hns/matchStatus";
import { putanjaUtakmice } from "@/lib/utakmica";
import type { Match } from "@/types/hns";

function Susjed({
  m,
  rel,
  ourTeamId,
}: {
  m: Match | null;
  rel: "prethodna" | "sljedeca";
  ourTeamId: number;
}) {
  if (!m) return null;

  const ms = m.kickoffAtUtcMs;
  const igrano =
    isFinished(m) &&
    m.score.home.current != null &&
    m.score.away.current != null;
  const domacin = m.homeTeam ? shortTeamName(m.homeTeam.name) : "?";
  const gost = m.awayTeam ? shortTeamName(m.awayTeam.name) : "?";

  return (
    <Link
      className={`susjed susjed--${rel}`}
      href={putanjaUtakmice(m)}
      prefetch={false}
    >
      <span className="susjed__lbl">
        {rel === "prethodna" ? (
          <>
            <span aria-hidden>←</span> Prethodna
          </>
        ) : (
          <>
            Sljedeća <span aria-hidden>→</span>
          </>
        )}
      </span>
      <span className="susjed__par">
        <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={28} />
        <span className="susjed__rez">
          {igrano
            ? `${m.score.home.current}:${m.score.away.current}`
            : ms != null && imaSatnicu(ms)
              ? formatKickoff(ms)
              : "-"}
        </span>
        <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={28} />
      </span>
      <span className="susjed__imena">
        {domacin} - {gost}
      </span>
      {ms != null && (
        <span className="susjed__dan mono">{formatDanKratko(ms)}</span>
      )}
    </Link>
  );
}

/**
 * Desni stupac: zapisnik i susjedne utakmice iste kategorije. Na desktopu
 * stoji zalijepljen ispod trake; na mobitelu dolazi iza panela, a zapisnik
 * se tada vidi samo uz Tijek (CSS), jer je njegov kraj.
 */
export default function Strana({
  zapisnik,
  prethodna,
  sljedeca,
  ourTeamId,
}: {
  zapisnik: React.ReactNode;
  prethodna: Match | null;
  sljedeca: Match | null;
  ourTeamId: number;
}) {
  return (
    <aside className="strana" aria-label="Zapisnik i susjedne utakmice">
      <div className="strana__zapisnik">{zapisnik}</div>
      {(prethodna || sljedeca) && (
        <nav className="susjedi" aria-label="Susjedne utakmice">
          <Susjed m={prethodna} rel="prethodna" ourTeamId={ourTeamId} />
          <Susjed m={sljedeca} rel="sljedeca" ourTeamId={ourTeamId} />
        </nav>
      )}
    </aside>
  );
}
