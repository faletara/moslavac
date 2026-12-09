import Link from "next/link";
import Crest from "@/components/home/Crest";
import { formatDanKratko, formatKickoff, imaSatnicu, shortTeamName } from "@/lib/format";
import { isFinished, isLive } from "@/lib/hns/matchStatus";
import { putanjaUtakmice } from "@/lib/utakmica";
import type { Match, MatchOfficial } from "@/types/hns";
import { Pribadaca } from "./Ikone";
import { adresaIgralista, uputeDoIgralista } from "./Paneli";

function Susjed({ m, rel, ourTeamId }: { m: Match | null; rel: "prethodna" | "sljedeca"; ourTeamId: number }) {
  if (!m) return null;

  const ms = m.kickoffAtUtcMs;
  const igrano = isFinished(m) && m.score.home.current != null && m.score.away.current != null;
  const domacin = m.homeTeam ? shortTeamName(m.homeTeam.name) : "?";
  const gost = m.awayTeam ? shortTeamName(m.awayTeam.name) : "?";

  return (
    <Link className={`susjed susjed--${rel}`} href={putanjaUtakmice(m)} prefetch={false}>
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
          {igrano ? `${m.score.home.current}:${m.score.away.current}` : ms != null && imaSatnicu(ms) ? formatKickoff(ms) : "-"}
        </span>
        <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={28} />
      </span>
      <span className="susjed__imena">
        {domacin} - {gost}
      </span>
      {ms != null && <span className="susjed__dan mono">{formatDanKratko(ms)}</span>}
    </Link>
  );
}

/**
 * Desni stupac na desktopu (igralište, suci, gledatelji) i poveznice na
 * susjedne utakmice iste kategorije. Na mobitelu ostaju samo poveznice, jer
 * je ostalo u zapisniku.
 */
export default function Strana({
  m,
  suci,
  prethodna,
  sljedeca,
  ourTeamId,
}: {
  m: Match;
  suci: MatchOfficial[];
  prethodna: Match | null;
  sljedeca: Match | null;
  ourTeamId: number;
}) {
  // Prije utakmice igralište s uputama nosi panel Najava.
  const f = isFinished(m) || isLive(m) ? m.facility : null;
  const upute = f ? uputeDoIgralista(f) : null;
  const gledatelji = m.attendance != null && m.attendance > 0 ? m.attendance : null;

  return (
    <aside className="strana" aria-label="O utakmici">
      {(f || suci.length > 0 || gledatelji) && (
        <div className="strana__info">
          {f && (
            <section className="strana__blok">
              <h2 className="strana__h">Igralište</h2>
              <p className="strana__veliko">{f.name}</p>
              {adresaIgralista(f) && <p className="strana__sitno">{adresaIgralista(f)}</p>}
              {upute && (
                <a className="strana__veza" href={upute} target="_blank" rel="noopener">
                  <Pribadaca />
                  Upute do igrališta<span className="sr"> (otvara Google karte)</span>
                </a>
              )}
            </section>
          )}
          {gledatelji && (
            <section className="strana__blok">
              <h2 className="strana__h">Gledatelji</h2>
              <p className="strana__broj">{gledatelji.toLocaleString("hr")}</p>
            </section>
          )}
          {suci.length > 0 && (
            <section className="strana__blok">
              <h2 className="strana__h">Suci</h2>
              <ul className="strana__suci">
                {suci.map((s, i) => (
                  <li key={`${s.personId ?? s.name}-${i}`}>
                    <span>{s.name}</span>
                    {s.role && <span className="strana__sitno">{s.role}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {(prethodna || sljedeca) && (
        <nav className="susjedi" aria-label="Susjedne utakmice">
          <Susjed m={prethodna} rel="prethodna" ourTeamId={ourTeamId} />
          <Susjed m={sljedeca} rel="sljedeca" ourTeamId={ourTeamId} />
        </nav>
      )}
    </aside>
  );
}
