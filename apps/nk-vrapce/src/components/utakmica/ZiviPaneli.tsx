"use client";

import { TabsPanel } from "@/components/sdk/tabs";
import { useState } from "react";
import Link from "next/link";
import Crest from "@/components/home/Crest";
import ImeIgraca from "@/components/igrac/ImeIgraca";
import {
  formatDatum,
  formatKickoff,
  formatRound,
  imaSatnicu,
  shortTeamName,
} from "@/lib/format";
import { calledOffLabel, isFinished, isLive } from "@/lib/hns/matchStatus";
import { putanjaNovosti } from "@/lib/novosti";
import {
  natjecanjeUtakmice,
  prikazaniDogadaji,
  redoviFormacije,
  stavkeTijekaZaPrikaz,
  stranaGola,
  uputeDoIgralista,
  type Rezultat,
  type TabUtakmice,
} from "@/lib/utakmica";
import type {
  Lineups,
  Match,
  MatchEvent,
  MatchOfficial,
  Player,
  TeamLineup,
} from "@/types/hns";
import type { News } from "@/types/news";
import { Izmjena, Karton, Lopta, Pribadaca, Promasaj } from "./Ikone";
import { useUzivo } from "./Uzivo";

const NASLOV: Record<TabUtakmice, string> = {
  najava: "Najava",
  tijek: "Tijek",
  postave: "Postave",
  tablica: "Tablica",
};

/**
 * Panel taba: uvijek u HTML-u (`keepMounted`), neaktivni s atributom `hidden`.
 * Bez trake tabova panel imenuje njegov naslov. Unutar `Uzivo`
 * panel postoji samo dok postoji i njegov tab, pa se Tijek i Postave pojave
 * kad ih ruta uživo donese.
 */
export function Panel({
  tab,
  traka: trakaServera,
  children,
}: {
  tab: TabUtakmice;
  traka: boolean;
  children: React.ReactNode;
}) {
  const uzivo = useUzivo();
  const traka = uzivo?.tabovi.traka ?? trakaServera;

  if (uzivo && !uzivo.tabovi.tabovi.includes(tab)) return null;

  return (
    <TabsPanel
      value={tab}
      keepMounted
      className={`panel panel--${tab}`}
      {...(traka ? {} : { "aria-labelledby": `${tab}-naslov` })}
    >
      <h2 className="panel__naslov" id={`${tab}-naslov`}>
        {NASLOV[tab]}
      </h2>
      {children}
    </TabsPanel>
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

/** `personId` za poveznicu samo kad igrač ima profil; inače ime ostaje tekst. */
function sProfilom(profili: readonly number[], personId: number | null | undefined): number | null {
  return personId != null && profili.includes(personId) ? personId : null;
}

/* ---------------- Tijek ---------------- */

function OpisDogadaja({
  d,
  rezultat,
  profili,
}: {
  d: MatchEvent;
  rezultat: Rezultat | null;
  /** Naši igrači s profilom; samo njihova imena vode na profil. */
  profili: readonly number[];
}) {
  const ime = imeIgraca(d.player);
  const igrac = ime ? (
    <ImeIgraca personId={sProfilom(profili, d.player?.personId)} ime={ime} />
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
                personId={sProfilom(profili, d.secondaryPlayer.personId)}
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

function kljucDogadaja(d: MatchEvent): string {
  return d.id != null ? String(d.id) : `${d.minute}-${d.orderNumber}-${d.kind}`;
}

/**
 * Vremenska crta kao FotMob: domaćin lijevo, gost desno, minuta u kružiću na
 * sredini. Dok utakmica traje najnoviji događaj je na vrhu, a događaj koji
 * stigne nakon učitavanja lagano uđe (bez animacije uz smanjeno kretanje).
 */
export function Tijek(props: {
  m: Match;
  dogadaji: MatchEvent[];
  ourTeamId: number;
  /** Naši igrači koji imaju profil (`profiliIgraca`). */
  profili: number[];
}) {
  const uzivo = useUzivo();
  const m = uzivo?.m ?? props.m;
  const dogadaji = uzivo?.dogadaji ?? props.dogadaji;
  const [poznati] = useState(() => new Set(dogadaji.map(kljucDogadaja)));
  const stavke = stavkeTijekaZaPrikaz(dogadaji, m);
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
        {stavke.map((s) => {
          if (s.vrsta === "granica") {
            return (
              <li
                key={`g-${s.naziv}`}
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

          const kljuc = kljucDogadaja(d);

          return (
            <li
              key={kljuc}
              className={`dog dog--${strana} dog--${d.kind}${poznati.has(kljuc) ? "" : " dog--novo"}`}
            >
              <span className="dog__min">{minuta(d)}</span>
              <span className="dog__opis">
                <OpisDogadaja
                  d={d}
                  rezultat={s.rezultat}
                  profili={
                    (d.side === "home"
                      ? m.homeTeam
                      : d.side === "away"
                        ? m.awayTeam
                        : null
                    )?.id === props.ourTeamId
                      ? props.profili
                      : []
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
  profili,
}: {
  p: Player;
  dogadaji: DogadajIgraca[];
  profili: readonly number[];
}) {
  return (
    <li className={`igr${p.captain ? " igr--kap" : ""}`}>
      <span className="igr__broj">{p.shirtNumber ?? ""}</span>
      <span className="igr__ime">
        <ImeIgraca personId={sProfilom(profili, p.personId)} ime={p.name} />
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
  profili,
}: {
  redovi: Player[][];
  formacija: string;
  dogadaji: Map<number, DogadajIgraca[]>;
  profili: readonly number[];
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
                      <ImeIgraca
                        personId={sProfilom(profili, p.personId)}
                        ime={p.name}
                      >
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
  profili: nasiProfili,
}: {
  postava: TeamLineup | null;
  team: Match["homeTeam"];
  ourTeamId: number;
  dogadaji: Map<number, DogadajIgraca[]>;
  profili: readonly number[];
}) {
  const igraci = [...(postava?.players ?? [])].sort(
    (a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0),
  );
  const prvih = igraci.filter((p) => p.starting);
  const klupa = igraci.filter((p) => !p.starting);
  const redovi = redoviFormacije(postava);
  const ime = team ? shortTeamName(team.name) : "";
  const nas = team?.id === ourTeamId;
  const profili = nas ? nasiProfili : [];
  const red = (p: Player) => (
    <Igrac
      key={p.personId ?? p.name}
      p={p}
      profili={profili}
      dogadaji={dogadaji.get(p.personId ?? -1) ?? []}
    />
  );

  return (
    <section
      className={`postava${nas ? " postava--mi" : ""}`}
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
              profili={profili}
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

/** Postave obje momčadi; unutar `Uzivo` s događajima i postavama iz rute uživo. */
export function Postave(props: {
  m: Match;
  postave: Lineups | null;
  dogadaji: MatchEvent[];
  ourTeamId: number;
  /** Naši igrači koji imaju profil (`profiliIgraca`). */
  profili: number[];
}) {
  const uzivo = useUzivo();
  const { ourTeamId } = props;
  const m = uzivo?.m ?? props.m;
  const postave = uzivo?.postave ?? props.postave;
  const dogadaji = uzivo?.dogadaji ?? props.dogadaji;

  if (!postave) return null;

  const mapa = dogadajiIgraca(dogadaji);

  return (
    <div className="postave">
      <Postava
        postava={postave.home}
        team={m.homeTeam}
        ourTeamId={ourTeamId}
        dogadaji={mapa}
        profili={props.profili}
      />
      <Postava
        postava={postave.away}
        team={m.awayTeam}
        ourTeamId={ourTeamId}
        dogadaji={mapa}
        profili={props.profili}
      />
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
export function Zapisnik(props: {
  m: Match;
  dogadaji: MatchEvent[];
  suci: MatchOfficial[];
  novost: News | null;
}) {
  const uzivo = useUzivo();
  const { suci, novost } = props;
  const m = uzivo?.m ?? props.m;
  const dogadaji = uzivo?.dogadaji ?? props.dogadaji;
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
        {prije ? "Podaci" : "Zapisnik"}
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
            {[natjecanjeUtakmice(m), formatRound(m.round)]
              .filter(Boolean)
              .join(", ")}
          </Red>
        )}
        {ms != null && (
          <Red naziv="Početak">
            {formatDatum(ms)}
            {imaSatnicu(ms)
              ? `, ${formatKickoff(ms)}`
              : prije
                ? ", satnica nije objavljena"
                : ""}
          </Red>
        )}
      </dl>
      {novost && (
        <Link
          className="zapisnik__novost"
          href={putanjaNovosti(novost)}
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

/* ---------------- Otkazana utakmica (vrh Najave) ---------------- */

/** Obavijest o otkazanoj ili odgođenoj utakmici; pojavi se i kad je ruta uživo javi. */
export function Otkaz(props: { m: Match }) {
  const m = useUzivo()?.m ?? props.m;
  const otkazano = calledOffLabel(m);

  if (!otkazano) return null;

  return (
    <section className="otkaz" aria-labelledby="otkaz-naslov">
      <h3 className="otkaz__naslov" id="otkaz-naslov">
        {otkazano}
      </h3>
      <p>
        {m.liveStatus === "POSTPONED"
          ? "Utakmica se ne igra u objavljenom terminu. Novi termin pojavit će se u rasporedu kad ga HNS objavi."
          : "Utakmica se neće igrati u objavljenom terminu."}
      </p>
    </section>
  );
}
