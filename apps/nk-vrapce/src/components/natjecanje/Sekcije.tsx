import Link from "next/link";
import Crest from "@/components/home/Crest";
import ImeIgraca from "@/components/igrac/ImeIgraca";
import { pluralForm } from "@/lib/helpers/plural";
import { calledOffLabel } from "@/lib/hns/matchStatus";
import { formatDanKratko, formatKickoff, imaSatnicu, ISHOD, shortTeamName } from "@/lib/format";
import {
  bezStrijelaca,
  nasIshod,
  poveznicaKluba,
  type KartoniIgraca,
  type PrikazTablice,
} from "@/lib/natjecanje";
import { putanjaUtakmice } from "@/lib/utakmica";
import type { CompetitionPlayerStat, Match, MatchOutcome, Team, TeamRanking } from "@/types/hns";

/* ---------- Zajedničko ---------- */

/** Klub kao tekst ili, kad postoji njegova stranica, kao poveznica. */
function Klub({ team, className }: { team: Team | null; className?: string }) {
  const ime = team ? shortTeamName(team.name) : "";
  const href = poveznicaKluba(team);

  return href ? (
    <Link href={href} className={className} prefetch={false}>
      {ime}
    </Link>
  ) : (
    <span className={className}>{ime}</span>
  );
}

export function Pilula({ ishod, className = "" }: { ishod: MatchOutcome; className?: string }) {
  const { slovo, rijec } = ISHOD[ishod];

  return (
    <span className={`natj-pilula natj-pilula--${slovo} ${className}`} title={rijec}>
      <span aria-hidden>{slovo}</span>
      <span className="sr">{rijec}</span>
    </span>
  );
}

function Prazno({ znak, children }: { znak: string; children: React.ReactNode }) {
  return (
    <div className="natj-prazno">
      <span className="natj-prazno__znak" aria-hidden>
        {znak}
      </span>
      <p>{children}</p>
    </div>
  );
}

function gr(r: TeamRanking): string {
  const d = r.goalsFor - r.goalsAgainst;

  return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0";
}

/* ---------- Tablica ---------- */

export function Tablica({
  prikaz,
  ourTeamId,
  natjecanje,
}: {
  prikaz: Exclude<PrikazTablice, { vrsta: "nema" }>;
  ourTeamId: number;
  natjecanje: string;
}) {
  const zavrsena = prikaz.vrsta === "zavrsena";
  const imaFormu = prikaz.vrsta !== "prazno" && prikaz.tablica.some((r) => r.form.length > 0);

  return (
    <section id="tablica" className="natj-sekcija natj-tablica" aria-labelledby="tablica-naslov">
      <div className="omot">
        <h2 id="tablica-naslov" className="natj-tablica__naslov">
          {prikaz.vrsta === "prazno" ? (
            <span className="natj-tablica__kolo">Tablica</span>
          ) : zavrsena ? (
            <span className="natj-tablica__zavrsena">{prikaz.naslov}</span>
          ) : (
            <span className="natj-tablica__kolo">{prikaz.naslov}</span>
          )}
          <span className="natj-tablica__tocka" aria-hidden>
            {" "}
            ·{" "}
          </span>
          <span className="natj-tablica__sezona">{prikaz.sezona}</span>
        </h2>

        {prikaz.vrsta === "prazno" ? (
          <Prazno znak="1.">Tablica se prikazuje nakon prvog odigranog kola.</Prazno>
        ) : (
          <>
            <table className="ljestvica">
              <caption className="sr">
                {natjecanje}, {prikaz.sezona}
                {zavrsena ? ", završena sezona" : ""}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="lj-poz">
                    <abbr title="Pozicija">Poz</abbr>
                  </th>
                  <th scope="col" className="lj-klub">
                    Klub
                  </th>
                  <th scope="col" className="lj-ut">
                    <abbr title="Utakmice">Ut</abbr>
                  </th>
                  <th scope="col" className="lj-pni lj-siroko">
                    <abbr title="Pobjede, neriješeno, izgubljeno">P-N-I</abbr>
                  </th>
                  <th scope="col" className="lj-gol lj-siroko">
                    Golovi
                  </th>
                  <th scope="col" className="lj-gr">
                    <abbr title="Gol-razlika">GR</abbr>
                  </th>
                  <th scope="col" className="lj-bod">
                    <abbr title="Bodovi">Bod</abbr>
                  </th>
                  {imaFormu && (
                    <th scope="col" className="lj-forma lj-siroko">
                      Forma
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {prikaz.tablica.map((r) => {
                  const mi = r.team?.id === ourTeamId;

                  return (
                    <tr key={r.team?.id ?? r.position} className={mi ? "lj-mi" : undefined} aria-current={mi ? "true" : undefined}>
                      <td className="lj-poz">{r.position}</td>
                      <th scope="row" className="lj-klub">
                        {mi ? (
                          <span className="lj-mi__klub">
                            <Crest team={r.team} ourTeamId={ourTeamId} size={96} className="lj-mi__grb" />
                            <span className="lj-mi__ime">Vrapče</span>
                          </span>
                        ) : (
                          <span className="lj-klub__redak">
                            <Crest team={r.team} ourTeamId={ourTeamId} size={20} className="lj-grb" />
                            <Klub team={r.team} className="lj-ime" />
                          </span>
                        )}
                      </th>
                      <td className="lj-ut">{r.played}</td>
                      <td className="lj-pni lj-siroko">
                        {r.wins}-{r.draws}-{r.losses}
                      </td>
                      <td className="lj-gol lj-siroko">
                        {r.goalsFor}:{r.goalsAgainst}
                      </td>
                      <td className="lj-gr">{gr(r)}</td>
                      <td className="lj-bod">{r.points}</td>
                      {imaFormu && (
                        <td className="lj-forma lj-siroko">
                          <span className="lj-forma__niz">
                            {r.form.slice(-5).map((ishod, i) => (
                              <Pilula key={i} ishod={ishod} className="natj-pilula--mala" />
                            ))}
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <dl className="natj-legenda">
              <div>
                <dt>Ut</dt>
                <dd>utakmice</dd>
              </div>
              <div className="lj-siroko">
                <dt>P-N-I</dt>
                <dd>pobjede, neriješeno, izgubljeno</dd>
              </div>
              <div className="lj-siroko">
                <dt>Golovi</dt>
                <dd>dani i primljeni</dd>
              </div>
              <div>
                <dt>GR</dt>
                <dd>gol-razlika</dd>
              </div>
              <div>
                <dt>Bod</dt>
                <dd>bodovi</dd>
              </div>
              {imaFormu && (
                <div className="lj-siroko natj-legenda__forma">
                  <dt>Forma</dt>
                  <dd>
                    <Pilula ishod="W" className="natj-pilula--mala" /> pobjeda
                    <Pilula ishod="D" className="natj-pilula--mala" /> neriješeno
                    <Pilula ishod="L" className="natj-pilula--mala" /> poraz, zadnjih pet utakmica
                  </dd>
                </div>
              )}
            </dl>
          </>
        )}
      </div>
    </section>
  );
}

/* ---------- Naše utakmice ---------- */

/** Kolo kupa iz HNS oznake: "1/16F" je 1/16 finala, "F" finale, ostalo kako jest. */
function koloKupa(round: string | null): { glavno: string; pod: string } {
  const r = round?.trim() ?? "";
  const dio = r.match(/^(\d+\/\d+)\s*F$/iu);

  if (dio) return { glavno: dio[1], pod: "finala" };
  if (/^F$/iu.test(r)) return { glavno: "F", pod: "finale" };
  if (/^(PF|SF)$/iu.test(r)) return { glavno: "1/2", pod: "finala" };

  return { glavno: r || "–", pod: "kolo" };
}

function Termin({ m }: { m: Match }) {
  const { home, away } = m.score;
  const otkazano = calledOffLabel(m);

  if (home.current != null && away.current != null && m.liveStatus === "PLAYED") {
    return (
      <span className="nu-rez">
        {home.current}
        <i>:</i>
        {away.current}
        {home.penalties != null && away.penalties != null && (
          <small className="nu-rez__pen">
            {home.penalties}:{away.penalties} <abbr title="nakon jedanaesteraca">jd.</abbr>
          </small>
        )}
      </span>
    );
  }

  if (otkazano) return <span className="nu-sat nu-sat--otkazano">{otkazano}</span>;

  return (
    <span className="nu-sat">
      {m.kickoffAtUtcMs != null && imaSatnicu(m.kickoffAtUtcMs) ? formatKickoff(m.kickoffAtUtcMs) : "–:–"}
    </span>
  );
}

export function NaseUtakmice({ utakmice, ourTeamId }: { utakmice: Match[]; ourTeamId: number }) {
  return (
    <section id="utakmice" className="natj-sekcija natj-utakmice" aria-labelledby="utakmice-naslov">
      <div className="omot">
        <h2 id="utakmice-naslov" className="natj-h2">
          Naše utakmice
        </h2>
        {utakmice.length === 0 ? (
          <Prazno znak="0">HNS nije objavio raspored ovog natjecanja.</Prazno>
        ) : (
          <ol className="nu">
            {utakmice.map((m, i) => {
              const ishod = nasIshod(m, ourTeamId);
              const broj = m.round && /^\d+$/.test(m.round) ? m.round : null;
              const kolo = koloKupa(m.round);
              const sadrzaj = (
                <>
                  <span className="nu-kolo">
                    <b className={broj ? undefined : "nu-kolo__kup"}>{broj ? `${broj}.` : kolo.glavno}</b>
                    <small>{broj ? "kolo" : kolo.pod}</small>
                  </span>
                  <span className="nu-dan">{m.kickoffAtUtcMs != null ? formatDanKratko(m.kickoffAtUtcMs) : "Termin nije objavljen"}</span>
                  <span className="nu-par">
                    <span className={`nu-tim nu-tim--d${m.homeTeam?.id === ourTeamId ? " mi" : ""}`}>
                      <span className="nu-tim__ime">{m.homeTeam ? shortTeamName(m.homeTeam.name) : "Domaćin"}</span>
                      <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={28} className="nu-tim__grb" />
                    </span>
                    <Termin m={m} />
                    <span className={`nu-tim nu-tim--g${m.awayTeam?.id === ourTeamId ? " mi" : ""}`}>
                      <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={28} className="nu-tim__grb" />
                      <span className="nu-tim__ime">{m.awayTeam ? shortTeamName(m.awayTeam.name) : "Gost"}</span>
                    </span>
                  </span>
                  <span className="nu-ishod">{ishod && <Pilula ishod={ishod} />}</span>
                </>
              );

              return (
                <li key={m.id ?? i}>
                  {m.allowDetail !== false && m.id != null ? (
                    <Link href={putanjaUtakmice(m)} className="nu-red" prefetch={false}>
                      {sadrzaj}
                    </Link>
                  ) : (
                    <div className="nu-red">{sadrzaj}</div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

/* ---------- Strijelci i kartoni ---------- */

const GOL = { one: "gol", few: "gola", many: "golova" };

const PRAZNI_STRIJELCI = {
  "bez-utakmica": "Nema odigranih utakmica u ovom natjecanju.",
  "bez-golova": "Vrapče nema postignutih golova u ovom natjecanju.",
  "bez-evidencije": "HNS za ovo natjecanje ne vodi strijelce.",
} as const;

export function Strijelci({
  strijelci,
  utakmice,
  ourTeamId,
}: {
  strijelci: CompetitionPlayerStat[];
  utakmice: Match[];
  ourTeamId: number;
}) {
  const najvise = strijelci[0]?.value ?? 0;

  return (
    <section id="strijelci" className="natj-stat" aria-labelledby="strijelci-naslov">
      <h2 id="strijelci-naslov" className="natj-h2">
        Strijelci
      </h2>
      {strijelci.length === 0 ? (
        <Prazno znak="0">{PRAZNI_STRIJELCI[bezStrijelaca(utakmice, ourTeamId)]}</Prazno>
      ) : (
        <ol className="st">
          {strijelci.map((s, i) => {
            const mjesto = 1 + strijelci.filter((d) => d.value > s.value).length;
            const prviUSkupini = i === 0 || strijelci[i - 1].value !== s.value;

            return (
              <li key={s.player?.personId ?? i} className={`st-red${mjesto === 1 ? " st-red--prvi" : ""}`}>
                <span className="st-mjesto">{prviUSkupini ? `${mjesto}.` : ""}</span>
                <ImeIgraca personId={s.player?.personId} ime={s.player?.name ?? ""} className="st-ime" />
                <span className="st-traka" aria-hidden>
                  <span style={{ width: `${(s.value / najvise) * 100}%` }} />
                </span>
                <span className="st-broj">
                  {s.value}
                  <span className="sr"> {pluralForm(s.value, GOL)}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function Kartoni({ kartoni, utakmice }: { kartoni: KartoniIgraca[]; utakmice: Match[] }) {
  const odigrano = utakmice.some((m) => m.liveStatus === "PLAYED");

  return (
    <section id="kartoni" className="natj-stat" aria-labelledby="kartoni-naslov">
      <h2 id="kartoni-naslov" className="natj-h2">
        Kartoni
      </h2>
      {kartoni.length === 0 ? (
        <Prazno znak="0">
          {odigrano ? "HNS za ovo natjecanje ne bilježi nijedan karton Vrapča." : "Nema odigranih utakmica u ovom natjecanju."}
        </Prazno>
      ) : (
        <table className="kt">
          <caption className="sr">Kartoni igrača Vrapča</caption>
          <thead>
            <tr>
              <th scope="col" className="kt-ime">
                Igrač
              </th>
              <th scope="col" className="kt-br">
                <span className="kt-karton kt-karton--zuti" aria-hidden />
                <span className="sr">Žuti</span>
              </th>
              <th scope="col" className="kt-br">
                <span className="kt-karton kt-karton--crveni" aria-hidden />
                <span className="sr">Crveni</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {kartoni.map((k) => (
              <tr key={k.personId ?? k.ime}>
                <th scope="row" className="kt-ime">
                  <ImeIgraca personId={k.personId} ime={k.ime} />
                </th>
                <td className={`kt-br${k.zuti === 0 ? " kt-nula" : ""}`}>{k.zuti}</td>
                <td className={`kt-br${k.crveni === 0 ? " kt-nula" : ""}${k.crveni > 0 ? " kt-crveni" : ""}`}>{k.crveni}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
