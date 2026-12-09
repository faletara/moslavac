import Link from "next/link";
import Crest from "@/components/home/Crest";
import {
  ISHOD,
  competitionLabel,
  formatDatum,
  shortTeamName,
} from "@/lib/format";
import { pluralForm } from "@/lib/helpers/plural";
import { calledOffLabel } from "@/lib/hns/matchStatus";
import {
  adresaIgralista,
  putanjaUtakmice,
  uputeDoIgralista,
} from "@/lib/utakmica";
import type { HeadToHead, Match, TeamRanking } from "@/types/hns";
import { Pribadaca } from "./Ikone";
import { Otkaz } from "./ZiviPaneli";

export { Panel, Postave, Tijek, Zapisnik } from "./ZiviPaneli";

/* ---------------- Tablica ---------------- */

export function Tablica({
  m,
  tablica,
  ourTeamId,
}: {
  m: Match;
  tablica: TeamRanking[];
  ourTeamId: number;
}) {
  const ids = [m.homeTeam?.id, m.awayTeam?.id];

  return (
    <div className="tablica-utakmice">
      <table>
        <caption className="sr">{m.competition?.name.trim()}</caption>
        <thead>
          <tr>
            <th scope="col" className="t-m">
              <abbr title="Mjesto">#</abbr>
            </th>
            <th scope="col" className="t-klub">
              Klub
            </th>
            <th scope="col">
              <abbr title="Utakmice">U</abbr>
            </th>
            <th scope="col" className="t-pni">
              <abbr title="Pobjede">P</abbr>
            </th>
            <th scope="col" className="t-pni">
              <abbr title="Neriješeno">N</abbr>
            </th>
            <th scope="col" className="t-pni">
              <abbr title="Izgubljeno">I</abbr>
            </th>
            <th scope="col" className="t-gol">
              Gol
            </th>
            <th scope="col" className="t-forma">
              Forma
            </th>
            <th scope="col" className="t-bod">
              Bod
            </th>
          </tr>
        </thead>
        <tbody>
          {tablica.map((r) => {
            const igra = r.team?.id != null && ids.includes(r.team.id);
            const mi = r.team?.id === ourTeamId;

            return (
              <tr
                key={r.team?.id ?? r.position}
                className={mi ? "mi" : igra ? "protivnik" : undefined}
                aria-current={igra ? "true" : undefined}
              >
                <td className="t-m">{r.position}.</td>
                <th scope="row" className="t-klub">
                  <Crest team={r.team} ourTeamId={ourTeamId} size={28} />
                  <span>{r.team ? shortTeamName(r.team.name) : ""}</span>
                </th>
                <td>{r.played}</td>
                <td className="t-pni">{r.wins}</td>
                <td className="t-pni">{r.draws}</td>
                <td className="t-pni">{r.losses}</td>
                <td className="t-gol">
                  {r.goalsFor}:{r.goalsAgainst}
                </td>
                <td className="t-forma">
                  <Forma forma={r.form} />
                </td>
                <td className="t-bod">{r.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {tablica.some((r) => r.form.length > 0) && (
        <LegendaForme className="t-forma-legenda" />
      )}
    </div>
  );
}

/* ---------------- Forma ---------------- */

/** Ključ slova forme; I je u monospaceu, pa se ne čita kao 1. */
export function LegendaForme({ className = "" }: { className?: string }) {
  return (
    <dl
      className={`legenda ${className}`}
      aria-label="Forma, zadnjih pet utakmica"
    >
      {(["W", "D", "L"] as const).map((k) => (
        <div key={k}>
          <dt className={`mforma__k forma__k--${ISHOD[k].slovo}`}>
            {ISHOD[k].slovo}
          </dt>
          <dd>{ISHOD[k].rijec}</dd>
        </div>
      ))}
    </dl>
  );
}

function Forma({ forma }: { forma: TeamRanking["form"] }) {
  if (forma.length === 0) return null;

  return (
    <span className="mforma">
      <span className="sr">Forma, zadnjih {forma.length}: </span>
      {forma.map((f, i) => (
        <span
          key={i}
          className={`mforma__k forma__k--${ISHOD[f].slovo}`}
          title={ISHOD[f].rijec}
        >
          <span aria-hidden>{ISHOD[f].slovo}</span>
          <span className="sr">
            {ISHOD[f].rijec}
            {i < forma.length - 1 ? ", " : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

/* ---------------- Najava ---------------- */

function MedusobniRed({ m, ourTeamId }: { m: Match; ourTeamId: number }) {
  const ishod = m.teamResult ? ISHOD[m.teamResult] : null;
  const ms = m.kickoffAtUtcMs;
  const label = competitionLabel(m.competition?.name ?? "");
  const sadrzaj = (
    <>
      <span className="susret__datum mono">
        {ms != null ? formatDatum(ms) : ""}
      </span>
      <span className="susret__par">
        <span
          className={`susret__klub susret__klub--d${m.homeTeam?.id === ourTeamId ? " mi" : ""}`}
        >
          {m.homeTeam ? shortTeamName(m.homeTeam.name) : "?"}
          <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={28} />
        </span>
        <span className="susret__rez">
          {m.score.home.current}:{m.score.away.current}
        </span>
        <span
          className={`susret__klub${m.awayTeam?.id === ourTeamId ? " mi" : ""}`}
        >
          <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={28} />
          {m.awayTeam ? shortTeamName(m.awayTeam.name) : "?"}
        </span>
      </span>
      <span className="susret__natjecanje">
        {label.competition} · {label.category.toLocaleLowerCase("hr")}
      </span>
      {ishod && (
        <span
          className={`susret__ishod mforma__k forma__k--${ishod.slovo}`}
          title={ishod.rijec}
        >
          <span aria-hidden>{ishod.slovo}</span>
          <span className="sr">{ishod.rijec}</span>
        </span>
      )}
    </>
  );

  return (
    <li>
      {m.id != null && m.allowDetail !== false ? (
        <Link className="susret" href={putanjaUtakmice(m)} prefetch={false}>
          {sadrzaj}
        </Link>
      ) : (
        <span className="susret">{sadrzaj}</span>
      )}
    </li>
  );
}

/** Međusobni susreti u kategoriji ove utakmice: zbroj i zadnjih pet. */
function Medusobno({ h2h, ourTeamId }: { h2h: HeadToHead; ourTeamId: number }) {
  const odigrane = h2h.matches;
  const { played, wins, draws, losses, goalsFor, goalsAgainst } = h2h.summary;

  return (
    <section className="medusobno" aria-labelledby="medusobno-naslov">
      <h3 className="uoci__lbl" id="medusobno-naslov">
        Međusobni susreti
      </h3>
      {played === 0 ? (
        <p className="prazno prazno--h2h">
          <span className="prazno__znak" aria-hidden>
            0
          </span>
          Ovo je prvi susret ovih momčadi u HNS zapisnicima za ovu kategoriju.
        </p>
      ) : (
        <>
          <dl className="h2h">
            <div className="h2h__ukupno">
              <dt>
                {pluralForm(played, {
                  one: "susret",
                  few: "susreta",
                  many: "susreta",
                })}
              </dt>
              <dd>{played}</dd>
            </div>
            <div className="h2h__p">
              <dt>{ISHOD.W.rijec}</dt>
              <dd>
                {wins}
                <span aria-hidden>{ISHOD.W.slovo}</span>
              </dd>
            </div>
            <div className="h2h__n">
              <dt>{ISHOD.D.rijec}</dt>
              <dd>
                {draws}
                <span aria-hidden>{ISHOD.D.slovo}</span>
              </dd>
            </div>
            <div className="h2h__i">
              <dt>{ISHOD.L.rijec}</dt>
              <dd>
                {losses}
                <span aria-hidden>{ISHOD.L.slovo}</span>
              </dd>
            </div>
            <div className="h2h__gol">
              <dt>golovi</dt>
              <dd>
                {goalsFor}:{goalsAgainst}
              </dd>
            </div>
          </dl>
          {odigrane.length > 0 && (
            <>
              <h4 className="postava__h">Zadnji susreti</h4>
              <ol className="susreti">
                {odigrane.slice(0, 5).map((u) => (
                  <MedusobniRed key={u.id} m={u} ourTeamId={ourTeamId} />
                ))}
              </ol>
            </>
          )}
        </>
      )}
    </section>
  );
}

export function Najava({
  m,
  tablica,
  h2h,
  ourTeamId,
}: {
  m: Match;
  tablica: TeamRanking[];
  h2h: HeadToHead | null;
  ourTeamId: number;
}) {
  const f = m.facility;
  const upute = f ? uputeDoIgralista(f) : null;
  const otkazano = calledOffLabel(m);
  const redovi = [m.homeTeam, m.awayTeam].map((t) => ({
    team: t,
    red: tablica.find((r) => r.team?.id != null && r.team.id === t?.id) ?? null,
  }));

  return (
    <div className="uoci">
      <Otkaz m={m} />
      <section className="uoci__gdje" aria-labelledby="uoci-gdje">
        <div className="uoci__mjesto">
          <h3 className="uoci__lbl" id="uoci-gdje">
            Igralište
          </h3>
          <p className="uoci__veliko">
            {f?.name ?? "Igralište nije objavljeno"}
          </p>
          {f && adresaIgralista(f) && (
            <p className="uoci__adresa">{adresaIgralista(f)}</p>
          )}
        </div>
        <div className="uoci__akcije">
          {m.kickoffAtUtcMs != null && m.id != null && !otkazano && (
            <a
              className="gumb gumb--zlato gumb--malo uoci__kalendar"
              href={`${putanjaUtakmice(m)}/kalendar.ics`}
              download
            >
              <Kalendar />
              Dodaj u kalendar
            </a>
          )}
          {upute && (
            <a
              className="gumb gumb--obrub gumb--malo"
              href={upute}
              target="_blank"
              rel="noopener"
            >
              <Pribadaca />
              Upute do igrališta
              <span className="sr"> (otvara Google karte)</span>
            </a>
          )}
        </div>
      </section>

      {redovi.some((r) => r.red) && (
        <section className="uoci__forma" aria-labelledby="uoci-forma">
          <h3 className="uoci__lbl" id="uoci-forma">
            Na tablici
          </h3>
          <ul className="usporedba">
            {redovi.map(({ team, red }) => (
              <li
                key={team?.id ?? team?.name}
                className={`usporedba__red${team?.id === ourTeamId ? " mi" : ""}`}
              >
                <span className="usporedba__klub">
                  <Crest team={team} ourTeamId={ourTeamId} size={36} />
                  {team ? shortTeamName(team.name) : "?"}
                </span>
                {red ? (
                  <>
                    <span className="usporedba__mjesto">
                      {red.position}.<span className="sr"> mjesto</span>
                    </span>
                    <span className="usporedba__bod">
                      {red.points} <small>bod.</small>
                    </span>
                    <Forma forma={red.form} />
                  </>
                ) : (
                  <span className="usporedba__nema">Nije u tablici</span>
                )}
              </li>
            ))}
          </ul>
          <LegendaForme />
        </section>
      )}

      {h2h && <Medusobno h2h={h2h} ourTeamId={ourTeamId} />}

      <p className="uoci__napomena">
        <span className="uoci__lbl">Postave</span>
        HNS ih objavljuje u zapisniku prije početka utakmice.
      </p>
    </div>
  );
}

function Kalendar() {
  return (
    <svg className="ikona" viewBox="0 0 20 20" aria-hidden focusable="false">
      <rect
        x="2.5"
        y="4"
        width="15"
        height="13.5"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M2.5 8.5h15M6.5 2v4M13.5 2v4"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}
