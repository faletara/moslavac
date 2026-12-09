import Link from "next/link";
import Crest from "@/components/home/Crest";
import {
  dodatakRezultata,
  formatDanKratko,
  formatKickoff,
  imaSatnicu,
  ISHOD,
  shortTeamName,
} from "@/lib/format";
import { isFinished } from "@/lib/hns/matchStatus";
import { nasIshod } from "@/lib/natjecanje";
import { putanjaRasporeda, type Kategorija } from "@/lib/raspored";
import { putanjaUtakmice } from "@/lib/utakmica";
import type { Match } from "@/types/hns";
import Dodatak from "@/components/zajednicko/Dodatak";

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
  const dodatak = igrano ? dodatakRezultata(m.score) : null;
  const ishod = igrano ? nasIshod(m, ourTeamId) : null;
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
              : "–:–"}
        </span>
        <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={28} />
      </span>
      <span className="susjed__imena">
        {domacin} - {gost}
      </span>
      {dodatak && <span className="susjed__dodatak mono"><Dodatak tekst={dodatak} /></span>}
      {(ms != null || ishod) && (
        <span className="susjed__dno">
          {ms != null && <span className="susjed__dan mono">{formatDanKratko(ms)}</span>}
          {ishod && (
            <span className={`mforma__k forma__k--${ISHOD[ishod].slovo}`} title={ISHOD[ishod].rijec}>
              <span aria-hidden>{ISHOD[ishod].slovo}</span>
              <span className="sr">{ISHOD[ishod].rijec}</span>
            </span>
          )}
        </span>
      )}
    </Link>
  );
}

/** Sljedeća utakmica kategorije još nije zakazana: kartica vodi na raspored. */
function BezSljedece({ kategorija }: { kategorija: Kategorija | null }) {
  const sadrzaj = (
    <>
      <span className="susjed__lbl">
        Sljedeća <span aria-hidden>→</span>
      </span>
      <span className="susjed__rez" aria-hidden>
        –:–
      </span>
      <span className="susjed__imena">Termin nije objavljen</span>
      {kategorija && <span className="susjed__dan mono">Raspored: {kategorija.naziv}</span>}
    </>
  );

  return kategorija ? (
    <Link className="susjed susjed--sljedeca susjed--bez" href={putanjaRasporeda(kategorija)} prefetch={false}>
      {sadrzaj}
    </Link>
  ) : (
    <div className="susjed susjed--sljedeca susjed--bez">{sadrzaj}</div>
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
  kategorija,
  ourTeamId,
}: {
  zapisnik: React.ReactNode;
  prethodna: Match | null;
  sljedeca: Match | null;
  kategorija: Kategorija | null;
  ourTeamId: number;
}) {
  return (
    <aside className="strana" aria-label="Podaci i susjedne utakmice">
      <div className="strana__zapisnik">{zapisnik}</div>
      {(prethodna || sljedeca) && (
        <nav className="susjedi" aria-label="Susjedne utakmice">
          <Susjed m={prethodna} rel="prethodna" ourTeamId={ourTeamId} />
          {sljedeca ? (
            <Susjed m={sljedeca} rel="sljedeca" ourTeamId={ourTeamId} />
          ) : (
            <BezSljedece kategorija={kategorija} />
          )}
        </nav>
      )}
    </aside>
  );
}
