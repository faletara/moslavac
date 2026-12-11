import type { Tally } from "@/lib/helpers/seasonStats";
import { pluralForm } from "@/lib/helpers/plural";
import { ISHOD, shortTeamName } from "@/lib/format";
import type { PrikazSezone } from "@/lib/home";
import Link from "next/link";
import Crest from "./Crest";

const BOD = { one: "Bod", few: "Boda", many: "Bodova" };

/** Brojke koje se odbroje: "8-4-3", "30:16". */
function Odbroj({ brojevi, znak }: { brojevi: number[]; znak: string }) {
  return brojevi.map((b, i) => (
    <span key={i}>
      {i > 0 && znak}
      <span data-broji={b}>{b}</span>
    </span>
  ));
}

const pni = (t: Tally) => [t.wins, t.draws, t.losses];

/**
 * Sezona seniora na jednom mjestu: golemo mjesto, forma kao tanka traka kolo po
 * kolo, i cijela tablica lige (na desktopu desno, inače ispod). Bodovi, omjer i
 * golovi idu kao brojke samo kad nas nema u tablici; inače ih nosi naš redak.
 * Što nema podataka, ne prikazuje se.
 */
export default function Sezona({
  sezona,
  ourTeamId,
}: {
  sezona: PrikazSezone;
  ourTeamId: number;
}) {
  const { stats, polozaj, tablica } = sezona;
  const odigrano = stats.played > 0;
  const imaSazetak = odigrano || polozaj != null;
  const imaTablicu = tablica.length > 0;
  // Bez našeg retka u tablici bodovi se računaju iz utakmica.
  const bodovi = polozaj?.bodovi ?? stats.points;

  return (
    <section
      className="sezona omot"
      id="sezona"
      aria-labelledby="sezona-naslov"
    >
      <header className="glava glava--sve">
        <h2 className="glava__naslov" id="sezona-naslov" data-p="naslov">
          Sezona <em>{sezona.oznaka.slice("Sezona ".length)}</em>
        </h2>
        <Link className="vrpca__sve" href={sezona.putanja} prefetch={false} data-p="gore">
          Sve <span className="sr">o natjecanju {sezona.liga}</span> <span aria-hidden>→</span>
        </Link>
      </header>

      <div className="sezona__lijevo">
        {imaSazetak && (
          <div className="sezona__vrh">
            {polozaj && (
              <p className="mjesto" data-p="gore">
                <span className="mjesto__broj">
                  <span data-broji={polozaj.mjesto}>{polozaj.mjesto}</span>.
                </span>
                <span className="mjesto__opis">mjesto na tablici</span>
              </p>
            )}

            {odigrano && !polozaj && (
              <dl className="brojke" data-p="brojke">
                <div className="brojka">
                  <dt>{pluralForm(bodovi, BOD)}</dt>
                  <dd className="brojka__v">
                    <span data-broji={bodovi}>{bodovi}</span>
                  </dd>
                </div>
                <div className="brojka">
                  <dt>Pobjede, neriješeno, porazi</dt>
                  <dd className="brojka__v">
                    <Odbroj brojevi={pni(stats)} znak="-" />
                  </dd>
                </div>
                <div className="brojka">
                  <dt>Golovi</dt>
                  <dd className="brojka__v">
                    <Odbroj
                      brojevi={[stats.goalsFor, stats.goalsAgainst]}
                      znak=":"
                    />
                  </dd>
                </div>
              </dl>
            )}
          </div>
        )}

        {stats.matches.length > 0 && (
          <div className="forma">
            <h3 className="forma__naslov">Forma</h3>
            <ol className="forma__niz" data-p="forma">
              {stats.matches.map((m, i) => {
                const ishod = ISHOD[m.outcome];
                const protivnik = m.opponent
                  ? shortTeamName(m.opponent.name)
                  : "?";
                const kolo = m.round ?? i + 1;
                const opis = `${kolo}. kolo: ${ishod.rijec} ${m.goalsFor}:${m.goalsAgainst}, ${m.isHome ? "doma" : "u gostima"}, ${protivnik}`;

                return (
                  <li
                    key={m.match.id ?? i}
                    className={`forma__k forma__k--${ishod.slovo}`}
                    title={opis}
                  >
                    <span aria-hidden>{ishod.slovo}</span>
                    <span className="sr">{opis}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {imaTablicu && (
        <div className="sezona__tablica" id="tablica">
          <h3 className="sezona__h3" data-p="gore">
            Tablica
          </h3>
          <div className="sezona__tablica-skrol">
            <table>
              <caption className="sr">
                {sezona.liga}, {sezona.oznaka}
              </caption>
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
                  <th scope="col" className="t-bod">
                    Bod
                  </th>
                </tr>
              </thead>
              <tbody data-p="redovi">
                {tablica.map((r) => {
                  const mi = r.highlight || r.team?.id === ourTeamId;

                  return (
                    <tr
                      key={r.team?.id ?? r.position}
                      className={mi ? "mi" : undefined}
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
                      <td className="t-bod">{r.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
