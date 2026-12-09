"use client";

import Crest from "@/components/home/Crest";
import Meta from "@/components/home/Meta";
import Mrvice from "@/components/zajednicko/Mrvice";
import { kategorijaUtakmice, putanjaRasporeda } from "@/lib/raspored";
import {
  competitionLabel,
  formatDatum,
  formatKickoff,
  formatMatchDay,
  formatRound,
  imaSatnicu,
  shortTeamName,
  zagrebDate,
} from "@/lib/format";
import {
  natpisStanja,
  prikazaniDogadaji,
  stranaGola,
  type StanjeUtakmice,
} from "@/lib/utakmica";
import type { Match, MatchEvent, MatchSide, Team } from "@/types/hns";
import { Karton, Lopta } from "./Ikone";
import { useUzivo } from "./Uzivo";

function ime(team: Team | null): string {
  return team ? shortTeamName(team.name) : "?";
}

function minuta(d: MatchEvent): string {
  return d.displayMinute?.trim() || (d.minute != null ? `${d.minute}'` : "");
}

function igrac(d: MatchEvent): string {
  return (
    d.player?.shortName?.trim() ||
    d.player?.name.trim() ||
    d.teamOfficial?.name.trim() ||
    "Nepoznat igrač"
  );
}

interface Trenutak {
  vrsta: "gol" | "crveni";
  ime: string;
  minute: string;
}

/** Golovi jedne strane po strijelcu ("V. Blagoev 52', 70'"), pa crveni kartoni. */
function trenuci(dogadaji: MatchEvent[], strana: MatchSide): Trenutak[] {
  const golovi = new Map<string, string[]>();
  const crveni: Trenutak[] = [];

  for (const d of prikazaniDogadaji(dogadaji)) {
    if (stranaGola(d) === strana) {
      const oznaka =
        d.kind === "own-goal"
          ? " (ag)"
          : d.type.code?.startsWith("PENALTY")
            ? " (11 m)"
            : "";

      golovi.set(igrac(d), [
        ...(golovi.get(igrac(d)) ?? []),
        `${minuta(d)}${oznaka}`,
      ]);
    } else if (d.kind === "red" && d.side === strana) {
      crveni.push({ vrsta: "crveni", ime: igrac(d), minute: minuta(d) });
    }
  }

  return [
    ...[...golovi].map(
      ([ime, m]): Trenutak => ({ vrsta: "gol", ime, minute: m.join(", ") }),
    ),
    ...crveni,
  ];
}

/** `.dvoboj__grb` je `clamp(56px, 7.4vw, 104px)`: na mobitelu dosta je grb od 128 px. */
const DANI = ["Nedjelja", "Ponedjeljak", "Utorak", "Srijeda", "Četvrtak", "Petak", "Subota"];
const GRB_SIZES = "(max-width: 757px) 56px, (max-width: 1405px) 7.4vw, 104px";

function Tim({
  team,
  strana,
  ourTeamId,
}: {
  team: Team | null;
  strana: "d" | "g";
  ourTeamId: number;
}) {
  return (
    <div className={`dvoboj__tim dvoboj__tim--${strana}`}>
      <span className="dvoboj__grb">
        <Crest
          team={team}
          ourTeamId={ourTeamId}
          size={96}
          priority
          sizes={GRB_SIZES}
        />
      </span>
      <span className={`dvoboj__ime${team?.id === ourTeamId ? " mi" : ""}`}>
        {ime(team)}
      </span>
    </div>
  );
}

function Trenuci({ popis, strana }: { popis: Trenutak[]; strana: "d" | "g" }) {
  return (
    <ul className={`dvoboj__trenuci dvoboj__trenuci--${strana}`}>
      {popis.map((t) => (
        <li
          key={`${t.vrsta}-${t.ime}-${t.minute}`}
          className={`dvoboj__trenutak dvoboj__trenutak--${t.vrsta}`}
        >
          {t.vrsta === "gol" ? (
            <Lopta className="ikona ikona--mala" />
          ) : (
            <Karton boja="crveni" />
          )}
          <span>
            {t.vrsta === "crveni" && (
              <span className="sr">Crveni karton: </span>
            )}
            {t.ime} <span className="dvoboj__min">{t.minute}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Kategorija i natjecanje s kolom iznad semafora. */
export function VrhDvoboja({ m }: { m: Match }) {
  const label = competitionLabel(m.competition?.name ?? "");

  return (
    <div className="dvoboj__vrh">
      <span className="oznaka oznaka--uzrast">{label.category}</span>
      <Meta
        className="dvoboj__natjecanje"
        stavke={[label.competition, formatRound(m.round)]}
      />
    </div>
  );
}

/**
 * Grbovi i rezultat na pločicama semafora (ili termin prije utakmice), uz
 * strijelce, stanje i metapodatke. Nosi ga heroj utakmice i heroj članka o
 * utakmici.
 */
export function Semafor({
  m,
  stanje,
  dogadaji,
  ourTeamId,
}: {
  m: Match;
  stanje: StanjeUtakmice;
  dogadaji: MatchEvent[];
  ourTeamId: number;
}) {
  const ms = m.kickoffAtUtcMs;
  const pocetak = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;
  const { home, away } = m.score;
  const igrano =
    (stanje === "pregled" || stanje === "uzivo") &&
    home.current != null &&
    away.current != null;
  const miDoma = m.homeTeam?.id === ourTeamId;
  const igraliste = m.facility
    ? [m.facility.name, m.facility.place].filter(Boolean).join(", ")
    : null;

  return (
    <div
      className={`dvoboj__semafor${igrano ? "" : " dvoboj__semafor--termin"}`}
      data-semafor
    >
      <Tim team={m.homeTeam} strana="d" ourTeamId={ourTeamId} />
      {igrano ? (
        <div className="dvoboj__rez" aria-hidden>
          <span className={`plocica${miDoma ? " plocica--mi" : ""}`}>
            <span className="plocica__z">{home.current}</span>
          </span>
          <span className="semafor__dv">
            <i />
            <i />
          </span>
          <span className={`plocica${miDoma ? "" : " plocica--mi"}`}>
            <span className="plocica__z">{away.current}</span>
          </span>
        </div>
      ) : (
        <p
          className={`dvoboj__termin${stanje === "otkazana" ? " dvoboj__termin--otkazan" : ""}`}
        >
          {ms != null ? (
            <>
              {stanje === "otkazana" && (
                <span className="sr">Prvotni termin: </span>
              )}
              <span className="dvoboj__termin-dan">{DANI[zagrebDate(ms).weekday]}</span>
              <span className="dvoboj__termin-datum">
                {zagrebDate(ms).day}. {zagrebDate(ms).month}.
                <span className="dvoboj__termin-god"> {zagrebDate(ms).year}.</span>
              </span>
              {pocetak ? (
                <span className="dvoboj__termin-sat">{pocetak}</span>
              ) : (
                <span className="dvoboj__termin-bez">
                  Satnica nije objavljena
                </span>
              )}
            </>
          ) : (
            <span className="dvoboj__termin-bez">
              Termin nije objavljen
            </span>
          )}
        </p>
      )}
      <Tim team={m.awayTeam} strana="g" ourTeamId={ourTeamId} />
      {igrano && (
        <>
          <Trenuci popis={trenuci(dogadaji, "home")} strana="d" />
          <Trenuci popis={trenuci(dogadaji, "away")} strana="g" />
        </>
      )}
      <div className="dvoboj__stanje">
        <p className={`dvoboj__natpis dvoboj__natpis--${stanje}`}>
          {stanje === "uzivo" && (
            <i className="dvoboj__tocka" aria-hidden />
          )}
          {natpisStanja(m)}
        </p>
        {igrano && home.half != null && away.half != null && (
          <p className="dvoboj__pol mono">
            Poluvrijeme {home.half}:{away.half}
          </p>
        )}
        {home.extra != null && away.extra != null && (
          <p className="dvoboj__pol mono">
            Nakon produžetaka {home.extra}:{away.extra}
          </p>
        )}
        {home.penalties != null && away.penalties != null && (
          <p className="dvoboj__pol mono">
            Jedanaesterci {home.penalties}:{away.penalties}
          </p>
        )}
        <Meta
          className="dvoboj__meta mono"
          stavke={
            igrano
              ? [ms != null ? formatDatum(ms) : null, pocetak, igraliste]
              : [igraliste]
          }
        />
      </div>
    </div>
  );
}

function MrviceUtakmice({ m, domacin, gost }: { m: Match; domacin: string; gost: string }) {
  const kategorija = kategorijaUtakmice(m);

  return (
    <Mrvice
      className="dvoboj__mrvice"
      stavke={[
        { naziv: "Početna", href: "/" },
        { naziv: "Utakmice", href: "/utakmice" },
        ...(kategorija ? [{ naziv: kategorija.naziv, href: putanjaRasporeda(kategorija) }] : []),
        { naziv: `${domacin} - ${gost}` },
      ]}
    />
  );
}

/**
 * Heroj utakmice: noćna plava dubina kao na početnoj, grbovi i rezultat na
 * pločicama semafora. Prije utakmice mjesto pločica zauzme termin (dan,
 * datum, satnica). Golovi i crveni kartoni stoje uz svoju momčad: na
 * desktopu u bočnim stupcima, na mobitelu ispod grbova. Unutar `Uzivo`
 * rezultat, stanje i događaji dolaze iz rute uživo.
 */
export default function Heroj(props: {
  m: Match;
  stanje: StanjeUtakmice;
  dogadaji: MatchEvent[];
  ourTeamId: number;
}) {
  const uzivo = useUzivo();
  const { ourTeamId } = props;
  const m = uzivo?.m ?? props.m;
  const stanje = uzivo?.stanje ?? props.stanje;
  const dogadaji = uzivo?.dogadaji ?? props.dogadaji;
  const { home, away } = m.score;
  const igrano =
    (stanje === "pregled" || stanje === "uzivo") &&
    home.current != null &&
    away.current != null;
  const domacin = ime(m.homeTeam);
  const gost = ime(m.awayTeam);
  const naslov = igrano
    ? `${domacin} ${home.current}:${away.current} ${gost}`
    : `${domacin} - ${gost}`;

  return (
    <section
      className="dvoboj"
      data-stanje={stanje}
      aria-labelledby="dvoboj-naslov"
    >
      <div className="omot dvoboj__omot">
        <MrviceUtakmice m={m} domacin={domacin} gost={gost} />
        <VrhDvoboja m={m} />

        <h1 className="sr" id="dvoboj-naslov">
          {naslov}
        </h1>

        <Semafor
          m={m}
          stanje={stanje}
          dogadaji={dogadaji}
          ourTeamId={ourTeamId}
        />
      </div>
    </section>
  );
}

/** Sažeti rezultat u sticky traci: grb, rezultat (ili satnica), grb, stanje i minuta uživo. */
export function Mini(props: {
  m: Match;
  stanje: StanjeUtakmice;
  ourTeamId: number;
}) {
  const uzivo = useUzivo();
  const { ourTeamId } = props;
  const m = uzivo?.m ?? props.m;
  const stanje = uzivo?.stanje ?? props.stanje;
  const { home, away } = m.score;
  const igrano =
    (stanje === "pregled" || stanje === "uzivo") &&
    home.current != null &&
    away.current != null;
  const ms = m.kickoffAtUtcMs;

  return (
    <div className="mini omot">
      <span className="mini__tim mini__tim--d">
        <span
          className={`mini__ime${m.homeTeam?.id === ourTeamId ? " mi" : ""}`}
        >
          {ime(m.homeTeam)}
        </span>
        <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={32} />
      </span>
      <span className={`mini__rez${igrano ? "" : " mini__rez--termin"}`}>
        {igrano ? (
          <>
            {home.current}
            <i>:</i>
            {away.current}
          </>
        ) : ms != null ? (
          [
            formatMatchDay(ms).split(", ")[1],
            imaSatnicu(ms) ? formatKickoff(ms) : null,
          ]
            .filter(Boolean)
            .join(" · ")
        ) : (
          "-"
        )}
      </span>
      <span className="mini__tim mini__tim--g">
        <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={32} />
        <span
          className={`mini__ime${m.awayTeam?.id === ourTeamId ? " mi" : ""}`}
        >
          {ime(m.awayTeam)}
        </span>
      </span>
      <span className={`mini__stanje mini__stanje--${stanje}`}>
        {natpisStanja(m)}
      </span>
    </div>
  );
}
