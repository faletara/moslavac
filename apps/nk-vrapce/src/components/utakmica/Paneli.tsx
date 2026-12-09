import Link from "next/link";
import Crest from "@/components/home/Crest";
import { TabsContent } from "@/components/ui/tabs";
import { ISHOD, formatDatum, formatKickoff, formatRound, imaSatnicu, shortTeamName, zagrebDate } from "@/lib/format";
import {
  prikazaniDogadaji,
  stavkeTijeka,
  stranaGola,
  type Rezultat,
  type TabUtakmice,
} from "@/lib/utakmica";
import type { Facility, Match, MatchEvent, MatchOfficial, Player, TeamLineup, TeamRanking } from "@/types/hns";
import type { News } from "@/types/news";
import { Izmjena, Karton, Lopta, Pribadaca, Promasaj } from "./Ikone";

const NASLOV: Record<TabUtakmice, string> = {
  najava: "Najava",
  tijek: "Tijek",
  postave: "Postave",
  tablica: "Tablica",
  pregled: "Zapisnik",
};

/** Panel taba: uvijek u HTML-u, neaktivni se skrivaju CSS-om. */
export function Panel({ tab, traka, children }: { tab: TabUtakmice; traka: boolean; children: React.ReactNode }) {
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

  return adresa ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adresa)}` : null;
}

/** HNS adresa i mjesto ponavljaju dijelove (", Zagreb, Hrvatska" + "Zagreb"): svaki dio jednom. */
export function adresaIgralista(f: Facility): string {
  const dijelovi = [f.address, f.place].flatMap((s) => (s ?? "").split(",")).map((s) => s.trim()).filter(Boolean);

  return [...new Map(dijelovi.map((d) => [d.toLocaleLowerCase("hr"), d])).values()].join(", ");
}

/* ---------------- Tijek ---------------- */

function OpisDogadaja({ d, rezultat }: { d: MatchEvent; rezultat: Rezultat | null }) {
  const igrac = imeIgraca(d.player) || d.teamOfficial?.name || "";

  if (d.kind === "goal" || d.kind === "own-goal") {
    const vrsta = d.kind === "own-goal" ? "Autogol" : d.type.code?.startsWith("PENALTY") ? "Jedanaesterac" : null;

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
          <span className="dog__pod">{d.type.name.trim() || (d.kind === "red" ? "Crveni karton" : "Žuti karton")}</span>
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
              {imeIgraca(d.secondaryPlayer)}
            </span>
          )}
        </span>
      </>
    );
  }

  return (
    <>
      {d.type.code === "PENALTY_FAILED" ? <Promasaj /> : <i className="dog__tocka" aria-hidden />}
      <span className="dog__tekst">
        <b>{igrac}</b>
        <span className="dog__pod">{d.type.name.trim()}</span>
      </span>
    </>
  );
}

/** Vremenska crta kao FotMob: domaćin lijevo, gost desno, minuta u kružiću na sredini. */
export function Tijek({ m, dogadaji }: { m: Match; dogadaji: MatchEvent[] }) {
  const stavke = stavkeTijeka(dogadaji, m);
  const ime = (strana: "home" | "away") => {
    const t = strana === "home" ? m.homeTeam : m.awayTeam;

    return t ? shortTeamName(t.name) : "";
  };

  if (stavke.length === 0) {
    return (
      <p className="prazno">
        <span className="prazno__znak" aria-hidden>
          {"0'"}
        </span>
        Događaji se upisuju u zapisnik tijekom utakmice.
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
              <li key={`g${i}`} className={`granica${s.naziv === "Kraj" ? " granica--kraj" : ""}`}>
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
            <li key={d.id ?? `d${i}`} className={`dog dog--${strana} dog--${d.kind}`}>
              <span className="dog__min">{minuta(d)}</span>
              <span className="dog__opis">
                <OpisDogadaja d={d} rezultat={s.rezultat} />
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

type DogadajIgraca = { vrsta: "gol" | "autogol" | "zuti" | "crveni" | "ulaz" | "izlaz"; minuta: string };

function dogadajiIgraca(dogadaji: MatchEvent[]): Map<number, DogadajIgraca[]> {
  const mapa = new Map<number, DogadajIgraca[]>();
  const dodaj = (p: Player | null, vrsta: DogadajIgraca["vrsta"], d: MatchEvent) => {
    if (p?.personId == null) return;
    mapa.set(p.personId, [...(mapa.get(p.personId) ?? []), { vrsta, minuta: minuta(d) }]);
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

function Igrac({ p, dogadaji }: { p: Player; dogadaji: DogadajIgraca[] }) {
  return (
    <li className={`igr${p.captain ? " igr--kap" : ""}`}>
      <span className="igr__broj">{p.shirtNumber ?? ""}</span>
      <span className="igr__ime">
        {p.name}
        {p.captain && (
          <abbr className="igr__kap" title="Kapetan">
            K
          </abbr>
        )}
        {p.position === "G" && <span className="igr__poz">Vratar</span>}
      </span>
      {dogadaji.length > 0 && <ul className="igr__dog">{dogadaji.map((e, i) => <ZnakDogadaja key={i} e={e} />)}</ul>}
    </li>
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
  const igraci = [...(postava?.players ?? [])].sort((a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0));
  const prvih = igraci.filter((p) => p.starting);
  const klupa = igraci.filter((p) => !p.starting);
  const ime = team ? shortTeamName(team.name) : "";
  const red = (p: Player) => <Igrac key={p.personId ?? p.name} p={p} dogadaji={dogadaji.get(p.personId ?? -1) ?? []} />;

  return (
    <section className={`postava${team?.id === ourTeamId ? " postava--mi" : ""}`} aria-label={ime}>
      <h3 className="postava__tim">
        <Crest team={team} ourTeamId={ourTeamId} size={40} />
        {ime}
      </h3>
      {igraci.length === 0 ? (
        <p className="prazno prazno--malo">HNS nije objavio postavu.</p>
      ) : (
        <>
          <h4 className="postava__h">Početnih {prvih.length}</h4>
          <ol className="postava__popis">{prvih.map(red)}</ol>
          {klupa.length > 0 && (
            <>
              <h4 className="postava__h">Klupa</h4>
              <ol className="postava__popis postava__popis--klupa">{klupa.map(red)}</ol>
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
      <Postava postava={postave.home} team={m.homeTeam} ourTeamId={ourTeamId} dogadaji={mapa} />
      <Postava postava={postave.away} team={m.awayTeam} ourTeamId={ourTeamId} dogadaji={mapa} />
    </div>
  );
}

/* ---------------- Tablica ---------------- */

export function Tablica({ m, tablica, ourTeamId }: { m: Match; tablica: TeamRanking[]; ourTeamId: number }) {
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
    </div>
  );
}

function Forma({ forma }: { forma: TeamRanking["form"] }) {
  if (forma.length === 0) return null;

  return (
    <span className="mforma">
      {forma.map((f, i) => (
        <span key={i} className={`mforma__k forma__k--${ISHOD[f].slovo}`} title={ISHOD[f].rijec}>
          <span aria-hidden>{ISHOD[f].slovo}</span>
          <span className="sr">{ISHOD[f].rijec}</span>
        </span>
      ))}
    </span>
  );
}

/* ---------------- Najava ---------------- */

const DANI = ["Nedjelja", "Ponedjeljak", "Utorak", "Srijeda", "Četvrtak", "Petak", "Subota"];

export function Najava({
  m,
  tablica,
  ourTeamId,
}: {
  m: Match;
  tablica: TeamRanking[];
  ourTeamId: number;
}) {
  const ms = m.kickoffAtUtcMs;
  const f = m.facility;
  const upute = f ? uputeDoIgralista(f) : null;
  const redovi = [m.homeTeam, m.awayTeam].map((t) => ({
    team: t,
    red: tablica.find((r) => r.team?.id != null && r.team.id === t?.id) ?? null,
  }));

  return (
    <div className="uoci">
      <div className="uoci__par">
        <section className="uoci__kartica uoci__kartica--kada" aria-labelledby="uoci-kada">
          <h3 className="uoci__lbl" id="uoci-kada">
            Kada
          </h3>
          {ms != null ? (
            <>
              <p className="uoci__dan">{DANI[zagrebDate(ms).weekday]}</p>
              <p className="uoci__veliko">{formatDatum(ms)}</p>
              {imaSatnicu(ms) ? (
                <p className="uoci__sat">{formatKickoff(ms)}</p>
              ) : (
                <p className="uoci__bez-sata">Satnica nije objavljena</p>
              )}
            </>
          ) : (
            <p className="uoci__veliko">Termin nije objavljen</p>
          )}
        </section>
        <section className="uoci__kartica uoci__kartica--gdje" aria-labelledby="uoci-gdje">
          <h3 className="uoci__lbl" id="uoci-gdje">
            Gdje
          </h3>
          {f ? (
            <>
              <p className="uoci__veliko">{f.name}</p>
              <p className="uoci__adresa">{adresaIgralista(f)}</p>
              {upute && (
                <a className="gumb gumb--zlato gumb--malo uoci__gumb" href={upute} target="_blank" rel="noopener">
                  <Pribadaca />
                  Upute do igrališta
                  <span className="sr"> (otvara Google karte)</span>
                </a>
              )}
            </>
          ) : (
            <p className="uoci__veliko">Igralište nije objavljeno</p>
          )}
        </section>
      </div>

      {redovi.some((r) => r.red) && (
        <section className="uoci__forma" aria-labelledby="uoci-forma">
          <h3 className="uoci__lbl" id="uoci-forma">
            Na tablici
          </h3>
          <ul className="usporedba">
            {redovi.map(({ team, red }) => (
              <li key={team?.id ?? team?.name} className={`usporedba__red${team?.id === ourTeamId ? " mi" : ""}`}>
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
        </section>
      )}

      <p className="uoci__napomena">
        <span className="uoci__lbl">Postave</span>
        HNS ih objavljuje u zapisniku prije početka utakmice.
      </p>
    </div>
  );
}

/* ---------------- Zapisnik (Pregled) ---------------- */

function Red({ naziv, children }: { naziv: string; children: React.ReactNode }) {
  return (
    <div className="zapisnik__red">
      <dt>{naziv}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Završni činjenični blok kao kod St. Paulija: svaki red je jedna vrsta
 * podatka, a red bez podatka se ne prikazuje.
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
  const { home, away } = m.score;
  const stavke = stavkeTijeka(dogadaji, m);
  const golovi = stavke.flatMap((s) =>
    s.vrsta === "dogadaj" && stranaGola(s.dogadaj) ? [{ d: s.dogadaj, rezultat: s.rezultat }] : [],
  );
  const kartoni = (kind: "yellow" | "red") => prikazaniDogadaji(dogadaji).filter((d) => d.kind === kind);
  const klub = (d: MatchEvent) => {
    const t = d.side === "home" ? m.homeTeam : d.side === "away" ? m.awayTeam : null;

    return t ? shortTeamName(t.name) : null;
  };
  const popisKartona = (lista: MatchEvent[]) =>
    lista.map((d) => `${imeIgraca(d.player) || d.teamOfficial?.name || ""} (${[klub(d), minuta(d)].filter(Boolean).join(", ")})`).join(", ");
  const zuti = kartoni("yellow");
  const crveni = kartoni("red");
  const ms = m.kickoffAtUtcMs;

  return (
    <div className="zapisnik">
      <dl className="zapisnik__popis">
        {home.current != null && away.current != null && (
          <Red naziv="Rezultat">
            <span className="zapisnik__rez">
              {home.current}:{away.current}
            </span>
            {home.half != null && away.half != null && <span className="zapisnik__pol"> ({home.half}:{away.half})</span>}
            {home.extra != null && away.extra != null && <span>, nakon produžetaka {home.extra}:{away.extra}</span>}
            {home.penalties != null && away.penalties != null && (
              <span>, jedanaesterci {home.penalties}:{away.penalties}</span>
            )}
          </Red>
        )}
        {golovi.length > 0 && (
          <Red naziv="Golovi">
            <ol className="zapisnik__golovi">
              {golovi.map(({ d, rezultat }, i) => (
                <li key={d.id ?? i}>
                  {rezultat && <b>{rez(rezultat)}</b>} {imeIgraca(d.player) || "Nepoznat strijelac"}
                  {d.kind === "own-goal" ? " (autogol)" : d.type.code?.startsWith("PENALTY") ? " (11 m)" : ""}{" "}
                  <span className="zapisnik__min">{minuta(d)}</span>
                </li>
              ))}
            </ol>
          </Red>
        )}
        {zuti.length > 0 && <Red naziv="Žuti kartoni">{popisKartona(zuti)}</Red>}
        {crveni.length > 0 && <Red naziv="Crveni kartoni">{popisKartona(crveni)}</Red>}
        {suci.length > 0 && (
          <Red naziv="Suci">
            <ul className="zapisnik__suci">
              {suci.map((s, i) => (
                <li key={`${s.personId ?? s.name}-${i}`}>
                  {s.name}
                  {s.role && <span className="zapisnik__uloga"> {s.role}</span>}
                </li>
              ))}
            </ul>
          </Red>
        )}
        {m.attendance != null && m.attendance > 0 && (
          <Red naziv="Gledatelji">{m.attendance.toLocaleString("hr")}</Red>
        )}
        {m.facility && <Red naziv="Igralište">{[m.facility.name, m.facility.place].filter(Boolean).join(", ")}</Red>}
        {m.competition && (
          <Red naziv="Natjecanje">{[m.competition.name.trim(), formatRound(m.round)].filter(Boolean).join(", ")}</Red>
        )}
        {ms != null && (
          <Red naziv="Datum">
            {formatDatum(ms)}
            {imaSatnicu(ms) ? `, ${formatKickoff(ms)}` : ""}
          </Red>
        )}
      </dl>
      {novost && (
        <Link className="zapisnik__novost" href={`/novosti/${novost.slug}`} prefetch={false}>
          <span className="uoci__lbl">Novost</span>
          {novost.title}
          <span aria-hidden> →</span>
        </Link>
      )}
    </div>
  );
}
