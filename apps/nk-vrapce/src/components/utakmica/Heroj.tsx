import Crest from "@/components/home/Crest";
import Meta from "@/components/home/Meta";
import { competitionLabel, formatDatum, formatKickoff, formatMatchDay, formatRound, imaSatnicu, shortTeamName } from "@/lib/format";
import { natpisStanja, prikazaniDogadaji, stranaGola, type StanjeUtakmice } from "@/lib/utakmica";
import type { Match, MatchEvent, MatchSide, Team } from "@/types/hns";
import { Lopta } from "./Ikone";

function ime(team: Team | null): string {
  return team ? shortTeamName(team.name) : "?";
}

function minuta(d: MatchEvent): string {
  return d.displayMinute?.trim() || (d.minute != null ? `${d.minute}'` : "");
}

/** Strijelci jedne strane, redom golova: "V. Blagoev 52', 70'". */
function strijelci(dogadaji: MatchEvent[], strana: MatchSide): { ime: string; minute: string }[] {
  const poIgracu = new Map<string, string[]>();

  for (const d of prikazaniDogadaji(dogadaji)) {
    if (stranaGola(d) !== strana) continue;

    const igrac = d.player?.shortName?.trim() || d.player?.name.trim() || "Nepoznat strijelac";
    const oznaka = d.kind === "own-goal" ? " (ag)" : d.type.code?.startsWith("PENALTY") ? " (11 m)" : "";

    poIgracu.set(igrac, [...(poIgracu.get(igrac) ?? []), `${minuta(d)}${oznaka}`]);
  }

  return [...poIgracu].map(([ime, minute]) => ({ ime, minute: minute.join(", ") }));
}

function Tim({ team, strana, ourTeamId }: { team: Team | null; strana: "d" | "g"; ourTeamId: number }) {
  return (
    <div className={`dvoboj__tim dvoboj__tim--${strana}`}>
      <span className="dvoboj__grb">
        <Crest team={team} ourTeamId={ourTeamId} size={96} />
      </span>
      <span className={`dvoboj__ime${team?.id === ourTeamId ? " mi" : ""}`}>{ime(team)}</span>
    </div>
  );
}

function Strijelci({ popis, strana }: { popis: ReturnType<typeof strijelci>; strana: "d" | "g" }) {
  if (popis.length === 0) return <div className={`dvoboj__strijelci dvoboj__strijelci--${strana}`} />;

  return (
    <ul className={`dvoboj__strijelci dvoboj__strijelci--${strana}`}>
      {popis.map((s) => (
        <li key={s.ime}>
          <Lopta className="ikona ikona--mala" />
          <span>
            {s.ime} <span className="dvoboj__min">{s.minute}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Heroj utakmice: noćna plava dubina kao na početnoj, grbovi, rezultat na
 * pločicama semafora (prije utakmice satnica), stanje, poluvrijeme i
 * strijelci ispod grba svoje momčadi.
 */
export default function Heroj({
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
  const label = competitionLabel(m.competition?.name ?? "");
  const ms = m.kickoffAtUtcMs;
  const pocetak = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;
  const sat = pocetak?.padStart(5, "0") ?? null;
  const { home, away } = m.score;
  const igrano = (stanje === "pregled" || stanje === "uzivo") && home.current != null && away.current != null;
  const miDoma = m.homeTeam?.id === ourTeamId;
  const ploce: [string, string] = igrano
    ? [String(home.current), String(away.current)]
    : sat && stanje === "najava"
      ? [sat.slice(0, 2), sat.slice(3)]
      : ["-", "-"];
  const natpis = natpisStanja(m);
  const domacin = ime(m.homeTeam);
  const gost = ime(m.awayTeam);
  const naslov = igrano ? `${domacin} ${home.current}:${away.current} ${gost}` : `${domacin} - ${gost}`;

  return (
    <section className="dvoboj" data-stanje={stanje} aria-labelledby="dvoboj-naslov">
      <div className="omot dvoboj__omot">
        <div className="dvoboj__vrh">
          <span className={`oznaka oznaka--${label.uzrast.toLocaleLowerCase("hr").replace(/\s+/g, "-")}`}>
            {label.category}
          </span>
          <Meta className="dvoboj__natjecanje" stavke={[label.competition, formatRound(m.round)]} />
        </div>

        <h1 className="sr" id="dvoboj-naslov">
          {naslov}
        </h1>

        <div className="dvoboj__semafor" data-semafor aria-hidden>
          <Tim team={m.homeTeam} strana="d" ourTeamId={ourTeamId} />
          <div className={`dvoboj__rez${igrano ? "" : " dvoboj__rez--sat"}`}>
            <span className={`plocica${miDoma ? " plocica--mi" : ""}`}>
              <span className="plocica__z">{ploce[0]}</span>
            </span>
            <span className="semafor__dv">
              <i />
              <i />
            </span>
            <span className={`plocica${miDoma ? "" : " plocica--mi"}`}>
              <span className="plocica__z">{ploce[1]}</span>
            </span>
          </div>
          <Tim team={m.awayTeam} strana="g" ourTeamId={ourTeamId} />
          <Strijelci popis={strijelci(dogadaji, "home")} strana="d" />
          <Strijelci popis={strijelci(dogadaji, "away")} strana="g" />
        </div>

        <div className="dvoboj__stanje">
          <p className={`dvoboj__natpis dvoboj__natpis--${stanje}`}>
            {stanje === "uzivo" && <i className="dvoboj__tocka" aria-hidden />}
            {natpis}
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
        </div>

        {stanje === "najava" && ms != null && <p className="dvoboj__datum">{formatMatchDay(ms)}</p>}

        <Meta
          className="dvoboj__meta mono"
          stavke={[
            stanje === "najava" ? null : ms != null ? formatDatum(ms) : null,
            pocetak ? (stanje === "najava" ? `Početak ${pocetak}` : pocetak) : stanje === "najava" ? "Satnica nije objavljena" : null,
            m.facility ? [m.facility.name, m.facility.place].filter(Boolean).join(", ") : null,
          ]}
        />
      </div>
    </section>
  );
}

/** Sažeti rezultat u sticky traci: grb, rezultat, grb, stanje. */
export function Mini({ m, stanje, ourTeamId }: { m: Match; stanje: StanjeUtakmice; ourTeamId: number }) {
  const { home, away } = m.score;
  const igrano = (stanje === "pregled" || stanje === "uzivo") && home.current != null && away.current != null;
  const ms = m.kickoffAtUtcMs;

  return (
    <div className="mini omot">
      <span className="mini__tim mini__tim--d">
        <span className={`mini__ime${m.homeTeam?.id === ourTeamId ? " mi" : ""}`}>{ime(m.homeTeam)}</span>
        <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={32} />
      </span>
      <span className="mini__rez">
        {igrano ? (
          <>
            {home.current}
            <i>:</i>
            {away.current}
          </>
        ) : ms != null && imaSatnicu(ms) ? (
          formatKickoff(ms)
        ) : (
          "-"
        )}
      </span>
      <span className="mini__tim mini__tim--g">
        <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={32} />
        <span className={`mini__ime${m.awayTeam?.id === ourTeamId ? " mi" : ""}`}>{ime(m.awayTeam)}</span>
      </span>
      <span className={`mini__stanje mini__stanje--${stanje}`}>{natpisStanja(m)}</span>
    </div>
  );
}
