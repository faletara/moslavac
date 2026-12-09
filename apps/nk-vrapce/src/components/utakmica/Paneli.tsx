import Link from "next/link";
import Crest from "@/components/home/Crest";
import ImeIgraca from "@/components/igrac/ImeIgraca";
import { TabsContent } from "@/components/ui/tabs";
import {
  ISHOD,
  competitionLabel,
  formatDatum,
  formatKickoff,
  formatRound,
  imaSatnicu,
  shortTeamName,
} from "@/lib/format";
import { pluralForm } from "@/lib/helpers/plural";
import { isFinished, isLive } from "@/lib/hns/matchStatus";
import {
  adresaIgralista,
  prikazaniDogadaji,
  redoviFormacije,
  putanjaUtakmice,
  stavkeTijeka,
  stranaGola,
  type Rezultat,
  type TabUtakmice,
} from "@/lib/utakmica";
import type {
  Facility,
  HeadToHead,
  Match,
  MatchEvent,
  MatchOfficial,
  Player,
  TeamLineup,
  TeamRanking,
} from "@/types/hns";
import type { News } from "@/types/news";
import { Izmjena, Karton, Lopta, Pribadaca, Promasaj } from "./Ikone";

const NASLOV: Record<TabUtakmice, string> = {
  najava: "Najava",
  tijek: "Tijek",
  postave: "Postave",
  tablica: "Tablica",
};

/** Panel taba: uvijek u HTML-u, neaktivni se skrivaju CSS-om. */
export function Panel({
  tab,
  traka,
  children,
}: {
  tab: TabUtakmice;
  traka: boolean;
  children: React.ReactNode;
}) {
  return (
    <TabsContent
      value={tab}
      forceMount
      className={`panel panel--${tab}`}
      aria-labelledby={traka ? undefined : `${tab}-naslov`}
    >
      <h2 className="panel__naslov" id={`${tab}-naslov`}>
        {NASLOV[tab]}
      </h2>
      {children}
    </TabsContent>
  );
}

function minuta(d: MatchEvent): string {
  return d.displayMinute?.trim() || (d.minute != null ? `${d.minute}'` : "");
}

function rez(r: Rezultat | null): string {
  return r ? `${r[0]}:${r[1]}` : "";
}

function imeIgraca(p: Player | null): string {
  return p?.name.trim() || "";
}

export function uputeDoIgralista(f: Facility): string | null {
  if (f.latitude != null && f.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${f.latitude},${f.longitude}`;
  }

  const adresa = [f.name, adresaIgralista(f)].filter(Boolean).join(", ");

  return adresa
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adresa)}`
    : null;
}

/* ---------------- Tijek ---------------- */

function OpisDogadaja({
  d,
  rezultat,
  nas,
}: {
  d: MatchEvent;
  rezultat: Rezultat | null;
  /** Događaj našeg kluba: ime igrača vodi na profil. */
  nas: boolean;
}) {
  const ime = imeIgraca(d.player);
  const igrac = ime ? (
    <ImeIgraca personId={nas ? d.player?.personId : null} ime={ime} />
  ) : (
    d.teamOfficial?.name || ""
  );

  if (d.kind === "goal" || d.kind === "own-goal") {
    const vrsta =
      d.kind === "own-goal"
        ? "Autogol"
        : d.type.code?.startsWith("PENALTY")
          ? "Jedanaesterac"
          : null;

    return (
      <>
        <Lopta />
        <span className="dog__tekst">
          <b>{igrac}</b>
          {vrsta && <span className="dog__pod">{vrsta}</span>}
        </span>
        {rezultat && <span className="dog__rez">{rez(rezultat)}</span>}
      </>
    );
  }

  if (d.kind === "yellow" || d.kind === "red") {
    return (
      <>
        <Karton boja={d.kind === "red" ? "crveni" : "zuti"} />
        <span className="dog__tekst">
          <b>{igrac}</b>
          <span className="dog__pod">
            {d.type.name.trim() ||
              (d.kind === "red" ? "Crveni karton" : "Žuti karton")}
          </span>
        </span>
      </>
    );
  }

  if (d.kind === "sub") {
    return (
      <>
        <Izmjena />
        <span className="dog__tekst">
          <b className="dog__ulaz">
            <span className="sr">Ulazi </span>
            {igrac}
          </b>
          {d.secondaryPlayer && (
            <span className="dog__izlaz">
              <span className="sr">izlazi </span>
              <ImeIgraca
                personId={nas ? d.secondaryPlayer.personId : null}
                ime={imeIgraca(d.secondaryPlayer)}
              />
            </span>
          )}
        </span>
      </>
    );
  }

  return (
    <>
      {d.type.code === "PENALTY_FAILED" ? (
        <Promasaj />
      ) : (
        <i className="dog__tocka" aria-hidden />
      )}
      <span className="dog__tekst">
        <b>{igrac}</b>
        <span className="dog__pod">{d.type.name.trim()}</span>
      </span>
    </>
  );
}

/** Vremenska crta kao FotMob: domaćin lijevo, gost desno, minuta u kružiću na sredini. */
export function Tijek({
  m,
  dogadaji,
  ourTeamId,
}: {
  m: Match;
  dogadaji: MatchEvent[];
  ourTeamId: number;
}) {
  const stavke = stavkeTijeka(dogadaji, m);
  const ime = (strana: "home" | "away") => {
    const t = strana === "home" ? m.homeTeam : m.awayTeam;

    return t ? shortTeamName(t.name) : "";
  };

  if (stavke.length === 0) {
    return isLive(m) ? (
      <p className="prazno">
        <span className="prazno__znak" aria-hidden>
          {"0'"}
        </span>
        Događaji se upisuju u zapisnik tijekom utakmice.
      </p>
    ) : (
      <p className="prazno prazno--malo">
        HNS za ovu utakmicu nije upisao događaje.
      </p>
    );
  }

  return (
    <div className="tijek">
      <p className="tijek__glava" aria-hidden>
        <span>{ime("home")}</span>
        <span>{ime("away")}</span>
      </p>
      <ol className="tijek__crta">
        {stavke.map((s, i) => {
          if (s.vrsta === "granica") {
            return (
              <li
                key={`g${i}`}
                className={`granica${s.naziv === "Kraj" ? " granica--kraj" : ""}`}
              >
                <span>
                  {s.naziv} {rez(s.rezultat)}
                </span>
              </li>
            );
          }

          const d = s.dogadaj;
          const strana = d.side === "away" ? "g" : "d";
          const zaKoga = stranaGola(d) ?? d.side;

          return (
            <li
              key={d.id ?? `d${i}`}
              className={`dog dog--${strana} dog--${d.kind}`}
            >
              <span className="dog__min">{minuta(d)}</span>
              <span className="dog__opis">
                <OpisDogadaja
                  d={d}
                  rezultat={s.rezultat}
                  nas={
                    (d.side === "home" ? m.homeTeam : d.side === "away" ? m.awayTeam : null)
                      ?.id === ourTeamId
                  }
                />
                {zaKoga && <span className="sr">, {ime(zaKoga)}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------------- Postave ---------------- */

type DogadajIgraca = {
  vrsta: "gol" | "autogol" | "zuti" | "crveni" | "ulaz" | "izlaz";
  minuta: string;
};

function dogadajiIgraca(dogadaji: MatchEvent[]): Map<number, DogadajIgraca[]> {
  const mapa = new Map<number, DogadajIgraca[]>();
  const dodaj = (
    p: Player | null,
    vrsta: DogadajIgraca["vrsta"],
    d: MatchEvent,
  ) => {
    if (p?.personId == null) return;
    mapa.set(p.personId, [
      ...(mapa.get(p.personId) ?? []),
      { vrsta, minuta: minuta(d) },
    ]);
  };

  for (const d of prikazaniDogadaji(dogadaji)) {
    if (d.kind === "goal") dodaj(d.player, "gol", d);
    else if (d.kind === "own-goal") dodaj(d.player, "autogol", d);
    else if (d.kind === "yellow") dodaj(d.player, "zuti", d);
    else if (d.kind === "red") dodaj(d.player, "crveni", d);
    else if (d.kind === "sub") {
      dodaj(d.player, "ulaz", d);
      dodaj(d.secondaryPlayer, "izlaz", d);
    }
  }

  return mapa;
}

const OPIS_DOGADAJA: Record<DogadajIgraca["vrsta"], string> = {
  gol: "gol",
  autogol: "autogol",
  zuti: "žuti karton",
  crveni: "crveni karton",
  ulaz: "ušao",
  izlaz: "izašao",
};

function ZnakDogadaja({ e }: { e: DogadajIgraca }) {
  return (
    <li className={`znak znak--${e.vrsta}`}>
      {e.vrsta === "gol" || e.vrsta === "autogol" ? (
        <Lopta className="ikona ikona--mala" />
      ) : e.vrsta === "zuti" || e.vrsta === "crveni" ? (
        <Karton boja={e.vrsta} />
      ) : (
        <span className="znak__strelica" aria-hidden>
          {e.vrsta === "ulaz" ? "↑" : "↓"}
        </span>
      )}
      <span className="sr">{OPIS_DOGADAJA[e.vrsta]} </span>
      {e.minuta}
    </li>
  );
}

function Igrac({
  p,
  dogadaji,
  nas,
}: {
  p: Player;
  dogadaji: DogadajIgraca[];
  nas: boolean;
}) {
  return (
    <li className={`igr${p.captain ? " igr--kap" : ""}`}>
      <span className="igr__broj">{p.shirtNumber ?? ""}</span>
      <span className="igr__ime">
        <ImeIgraca personId={nas ? p.personId : null} ime={p.name} />
        {p.captain && (
          <abbr className="igr__kap" title="Kapetan">
            K
          </abbr>
        )}
        {p.position === "G" && <span className="igr__poz">Vratar</span>}
      </span>
      {dogadaji.length > 0 && (
        <ul className="igr__dog">
          {dogadaji.map((e, i) => (
            <ZnakDogadaja key={i} e={e} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Prvih 11 na terenu, kad HNS ima formaciju i pozicije svih igrača. */
function Teren({
  redovi,
  formacija,
  dogadaji,
  nas,
}: {
  redovi: Player[][];
  formacija: string;
  dogadaji: Map<number, DogadajIgraca[]>;
  nas: boolean;
}) {
  return (
    <figure className="teren">
      <figcaption className="postava__h">Formacija {formacija}</figcaption>
      <ol className="teren__polje">
        {redovi.map((red, i) => (
          <li key={i} className="teren__red">
            <ol>
              {red.map((p) => {
                const dog = dogadaji.get(p.personId ?? -1) ?? [];

                return (
                  <li key={p.personId ?? p.name} className="teren__igr">
                    <span className="teren__broj">{p.shirtNumber ?? ""}</span>
                    <span className="teren__ime">
                      <ImeIgraca personId={nas ? p.personId : null} ime={p.name}>
                        {p.formationShortName || p.shortName || p.name}
                      </ImeIgraca>
                      {p.captain && (
                        <abbr className="igr__kap" title="Kapetan">
                          K
                        </abbr>
                      )}
                    </span>
                    {dog.length > 0 && (
                      <ul className="teren__dog">
                        {dog.map((e, k) => (
                          <ZnakDogadaja key={k} e={e} />
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
    </figure>
  );
}

function Postava({
  postava,
  team,
  ourTeamId,
  dogadaji,
}: {
  postava: TeamLineup | null;
  team: Match["homeTeam"];
  ourTeamId: number;
  dogadaji: Map<number, DogadajIgraca[]>;
}) {
  const igraci = [...(postava?.players ?? [])].sort(
    (a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0),
  );
  const prvih = igraci.filter((p) => p.starting);
  const klupa = igraci.filter((p) => !p.starting);
  const redovi = redoviFormacije(postava);
  const ime = team ? shortTeamName(team.name) : "";
  const nas = team?.id === ourTeamId;
  const red = (p: Player) => (
    <Igrac
      key={p.personId ?? p.name}
      p={p}
      dogadaji={dogadaji.get(p.personId ?? -1) ?? []}
      nas={nas}
    />
  );

  return (
    <section
      className={`postava${team?.id === ourTeamId ? " postava--mi" : ""}`}
      aria-label={ime}
    >
      <h3 className="postava__tim">
        <Crest team={team} ourTeamId={ourTeamId} size={40} />
        {ime}
      </h3>
      {igraci.length === 0 ? (
        <p className="prazno prazno--malo">HNS nije objavio postavu.</p>
      ) : (
        <>
          {redovi && postava?.formation ? (
            <Teren
              redovi={redovi}
              formacija={postava.formation}
              dogadaji={dogadaji}
              nas={nas}
            />
          ) : (
            <>
              <h4 className="postava__h">Početnih {prvih.length}</h4>
              <ol className="postava__popis">{prvih.map(red)}</ol>
            </>
          )}
          {klupa.length > 0 && (
            <>
              <h4 className="postava__h">Klupa</h4>
              <ol className="postava__popis postava__popis--klupa">
                {klupa.map(red)}
              </ol>
            </>
          )}
        </>
      )}
      {(postava?.officials.length ?? 0) > 0 && (
        <dl className="postava__strucni">
          {postava?.officials.map((o, i) => (
            <div key={`${o.personId ?? o.name}-${i}`}>
              <dt>{o.role || "Stručni stožer"}</dt>
              <dd>{o.name}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export function Postave({
  m,
  postave,
  dogadaji,
  ourTeamId,
}: {
  m: Match;
  postave: { home: TeamLineup | null; away: TeamLineup | null };
  dogadaji: MatchEvent[];
  ourTeamId: number;
}) {
  const mapa = dogadajiIgraca(dogadaji);

  return (
    <div className="postave">
      <Postava
        postava={postave.home}
        team={m.homeTeam}
        ourTeamId={ourTeamId}
        dogadaji={mapa}
      />
      <Postava
        postava={postave.away}
        team={m.awayTeam}
        ourTeamId={ourTeamId}
        dogadaji={mapa}
      />
    </div>
  );
}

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
  const redovi = [m.homeTeam, m.awayTeam].map((t) => ({
    team: t,
    red: tablica.find((r) => r.team?.id != null && r.team.id === t?.id) ?? null,
  }));

  return (
    <div className="uoci">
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
          {m.kickoffAtUtcMs != null && m.id != null && (
            <a
              className="gumb gumb--zlato gumb--malo"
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

/* ---------------- Zapisnik (desni stupac; na mobitelu kraj Tijeka) ---------------- */

function Red({
  naziv,
  children,
}: {
  naziv: string;
  children: React.ReactNode;
}) {
  return (
    <div className="zapisnik__red">
      <dt>{naziv}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Činjenični blok kao kod St. Paulija: svaki red je jedna vrsta podatka, a
 * red bez podatka se ne prikazuje. Golova nema: njih već pokazuju heroj i
 * tijek. Kartoni idu u retku, kao u zapisniku.
 */
export function Zapisnik({
  m,
  dogadaji,
  suci,
  novost,
}: {
  m: Match;
  dogadaji: MatchEvent[];
  suci: MatchOfficial[];
  novost: News | null;
}) {
  const kartoni = (kind: "yellow" | "red") =>
    prikazaniDogadaji(dogadaji).filter((d) => d.kind === kind);
  const prezime = (d: MatchEvent) =>
    d.player?.shortName?.trim() ||
    imeIgraca(d.player) ||
    d.teamOfficial?.name ||
    "";
  const popis = (lista: MatchEvent[]) =>
    lista
      .map((d) => {
        const min = minuta(d).replace("'", ".");
        return min ? `${prezime(d)} (${min})` : prezime(d);
      })
      .join(", ");
  const zuti = kartoni("yellow");
  const crveni = kartoni("red");
  const ms = m.kickoffAtUtcMs;
  const f = m.facility;
  const upute = f ? uputeDoIgralista(f) : null;
  const prije = !isFinished(m) && !isLive(m);

  return (
    <section className="zapisnik" aria-labelledby="zapisnik-naslov">
      <h2 className="zapisnik__naslov" id="zapisnik-naslov">
        Zapisnik
      </h2>
      <dl className="zapisnik__popis">
        {zuti.length > 0 && <Red naziv="Žuti kartoni">{popis(zuti)}</Red>}
        {crveni.length > 0 && <Red naziv="Crveni kartoni">{popis(crveni)}</Red>}
        {suci.length > 0 && (
          <Red naziv="Suci">
            <ul className="zapisnik__suci">
              {suci.map((s, i) => (
                <li key={`${s.personId ?? s.name}-${i}`}>
                  <span>{s.name}</span>
                  {s.role && <span className="zapisnik__uloga">{s.role}</span>}
                </li>
              ))}
            </ul>
          </Red>
        )}
        {m.attendance != null && m.attendance > 0 && (
          <Red naziv="Gledatelji">
            <span className="zapisnik__broj">
              {m.attendance.toLocaleString("hr")}
            </span>
          </Red>
        )}
        {f && !prije && (
          <Red naziv="Igralište">
            {[f.name, f.place].filter(Boolean).join(", ")}
            {upute && (
              <a
                className="zapisnik__veza"
                href={upute}
                target="_blank"
                rel="noopener"
              >
                <Pribadaca />
                Upute
                <span className="sr"> do igrališta (otvara Google karte)</span>
              </a>
            )}
          </Red>
        )}
        {m.competition && (
          <Red naziv="Natjecanje">
            {[m.competition.name.trim(), formatRound(m.round)]
              .filter(Boolean)
              .join(", ")}
          </Red>
        )}
        {ms != null && (
          <Red naziv="Početak">
            {formatDatum(ms)}
            {imaSatnicu(ms) ? `, ${formatKickoff(ms)}` : ""}
          </Red>
        )}
      </dl>
      {novost && (
        <Link
          className="zapisnik__novost"
          href={`/novosti/${novost.slug}`}
          prefetch={false}
        >
          <span className="uoci__lbl">Novost</span>
          {novost.title}
          <span aria-hidden> →</span>
        </Link>
      )}
    </section>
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
