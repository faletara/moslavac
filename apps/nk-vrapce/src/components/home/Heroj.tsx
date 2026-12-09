import Link from "next/link";
import { RefreshWhile } from "@/components/ui/refresh-while";
import { liveMinute } from "@/lib/hns/matchStatus";
import type { Facility, Match } from "@/types/hns";
import { formatDanKratko, formatKickoff, formatMatchDay, imaSatnicu, shortTeamName } from "@/lib/format";
import type { Sekcija } from "@/lib/home";
import type { StanjeHeroja } from "@/lib/trenutak";
import { putanjaUtakmice } from "@/lib/utakmica";
import Crest from "./Crest";
import { kontekstHeroja } from "./kontekst";
import Meta from "./Meta";

interface HerojProps {
  stanje: StanjeHeroja;
  igraliste: Facility | null;
  ourTeamId: number;
  sekcije: Set<Sekcija>;
}

/** Stranica se dok traje utakmica osvježava svake minute. */
const OSVJEZI_UZIVO_MS = 60_000;

/**
 * Prvi ekran, kompozicija B: plava ploha, golemo VRAPČE s fotkom igrališta u
 * slovima u pozadini, a u prvom planu utakmica seniora koja je sada važna:
 * uživo, najava (danas, sutra ili sljedeća) ili rezultat.
 */
export default function Heroj({ stanje, igraliste, ourTeamId, sekcije }: HerojProps) {
  return (
    <section className="uvod uvod--b" aria-labelledby="uvod-naslov">
      <div className="uvod__scena">
        <h1 className="uvod__rijec" id="uvod-naslov">
          <span className="sr">NK Vrapče</span>
          <span className="uvod__slova" aria-hidden data-p="h-slova">
            Vrapče
          </span>
        </h1>

        <div className="omot uvod__ploha-omot">
          {stanje.vrsta === "uzivo" && (
            <>
              <RefreshWhile active intervalMs={OSVJEZI_UZIVO_MS} />
              <Semafor match={stanje.utakmica} ourTeamId={ourTeamId} uzivo />
            </>
          )}
          {stanje.vrsta === "zadnja" && (
            <Semafor match={stanje.utakmica} ourTeamId={ourTeamId}>
              {stanje.uz && <MalaSljedeca match={stanje.uz} ourTeamId={ourTeamId} />}
            </Semafor>
          )}
          {stanje.vrsta === "sljedeca" && (
            <Najava match={stanje.utakmica} dan={stanje.dan} venue={igraliste} ourTeamId={ourTeamId}>
              {stanje.uz && <MalaZadnja match={stanje.uz} ourTeamId={ourTeamId} />}
            </Najava>
          )}
          {stanje.vrsta === "prazno" && sekcije.has("raspored") && (
            <p className="uvod__prazno">
              <a className="gumb gumb--zlato" href="#raspored">
                Raspored <span aria-hidden>↓</span>
              </a>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function imena(match: Match, ourTeamId: number) {
  return {
    domacin: match.homeTeam ? shortTeamName(match.homeTeam.name) : "?",
    gost: match.awayTeam ? shortTeamName(match.awayTeam.name) : "?",
    miDoma: match.homeTeam?.id === ourTeamId,
  };
}

function Tim({ match, strana, ourTeamId }: { match: Match; strana: "d" | "g"; ourTeamId: number }) {
  const team = strana === "d" ? match.homeTeam : match.awayTeam;
  const mi = team?.id === ourTeamId;

  return (
    <div className={`semafor__tim semafor__tim--${strana}`}>
      <Crest team={team} ourTeamId={ourTeamId} size={80} sizes="(max-width: 640px) 40px, (max-width: 1040px) 52px, (max-width: 1600px) 5vw, 80px" />
      <span className={`semafor__ime${mi ? " mi" : ""}`}>{team ? shortTeamName(team.name) : "?"}</span>
    </div>
  );
}

/** Rezultat na split-flap semaforu: odigrana utakmica ili utakmica uživo. */
function Semafor({
  match,
  ourTeamId,
  uzivo = false,
  children,
}: {
  match: Match;
  ourTeamId: number;
  uzivo?: boolean;
  children?: React.ReactNode;
}) {
  const { domacin, gost, miDoma } = imena(match, ourTeamId);
  const golDoma = match.score.home.current ?? 0;
  const golGost = match.score.away.current ?? 0;
  const minuta = uzivo ? liveMinute(match) : null;

  return (
    <article className={`ploha${uzivo ? " ploha--uzivo" : ""}`} aria-labelledby="rez-naslov" data-p="h-ploha">
      {uzivo && (
        <p className="ploha__zadnja">
          <i className="ploha__tocka" aria-hidden />
          Uživo{minuta ? ` ${minuta}` : ""}
        </p>
      )}
      <h2 className="sr" id="rez-naslov">
        {uzivo ? "Uživo: " : "Zadnja utakmica seniora: "}
        {domacin} {golDoma}, {gost} {golGost}
      </h2>
      {!uzivo && <Kontekst stavke={kontekstHeroja("zadnja", match)} />}
      <div className="semafor" aria-hidden>
        <Tim match={match} strana="d" ourTeamId={ourTeamId} />
        <div className="semafor__rez">
          <span className={`plocica${miDoma ? " plocica--mi" : ""}`}>
            <span className="plocica__z" data-znam={golDoma}>
              {golDoma}
            </span>
          </span>
          <span className="semafor__dv">
            <i />
            <i />
          </span>
          <span className={`plocica${miDoma ? "" : " plocica--mi"}`}>
            <span className="plocica__z" data-znam={golGost}>
              {golGost}
            </span>
          </span>
        </div>
        <Tim match={match} strana="g" ourTeamId={ourTeamId} />
      </div>
      <Detalji match={match} />
      {children && <div className="ploha__dno">{children}</div>}
    </article>
  );
}

/** Mono redak iznad semafora; stavka se ne lomi ("Sub 28. 11." ostaje u jednom retku). */
function Kontekst({ stavke }: { stavke: string[] }) {
  return (
    <p className="ploha__kontekst mono">
      {stavke.map((s, i) => (
        <span key={s}>
          {i > 0 && " "}
          <span className="ploha__stavka">
            {s}
            {i < stavke.length - 1 && " ·"}
          </span>
        </span>
      ))}
    </p>
  );
}

/** Poveznica na stranicu utakmice, kanonskim slugom. */
function Detalji({ match }: { match: Match }) {
  if (match.id == null) return null;

  return (
    <p className="ploha__akcija">
      <Link className="gumb gumb--zlato" href={putanjaUtakmice(match)} prefetch={false}>
        Detalji utakmice <span aria-hidden>→</span>
      </Link>
    </p>
  );
}

const DAN = { danas: "Danas", sutra: "Sutra" } as const;

/** Najava utakmice seniora: semafor nosi satnicu umjesto rezultata. */
function Najava({
  match,
  dan,
  venue,
  ourTeamId,
  children,
}: {
  match: Match;
  dan: "danas" | "sutra" | null;
  venue: Facility | null;
  ourTeamId: number;
  children: React.ReactNode;
}) {
  const { domacin, gost } = imena(match, ourTeamId);
  const ms = match.kickoffAtUtcMs;
  const sat = ms != null && imaSatnicu(ms) ? formatKickoff(ms).padStart(5, "0") : null;
  const datum = ms != null ? formatMatchDay(ms) : null;

  return (
    <article className="ploha ploha--najava" aria-labelledby="rez-naslov" data-p="h-ploha">
      <h2 className="sr" id="rez-naslov">
        {dan ? `${DAN[dan]}, ` : datum ? `${datum}, ` : ""}
        {sat ? `u ${sat}, ` : ""}
        {domacin} - {gost}
        {venue ? `, ${venue.name}` : ""}
      </h2>
      <Kontekst stavke={kontekstHeroja("sljedeca", match)} />
      <div className="semafor" aria-hidden>
        <Tim match={match} strana="d" ourTeamId={ourTeamId} />
        <div className="semafor__rez">
          <span className="plocica plocica--sat plocica--mi">
            <span className="plocica__z">{sat ? sat.slice(0, 2) : "-"}</span>
          </span>
          <span className="semafor__dv">
            <i />
            <i />
          </span>
          <span className="plocica plocica--sat">
            <span className="plocica__z">{sat ? sat.slice(3) : "-"}</span>
          </span>
        </div>
        <Tim match={match} strana="g" ourTeamId={ourTeamId} />
      </div>
      <Detalji match={match} />
      <div className="ploha__dno">
        <div className="najava">
          <p className="najava__dan">{dan ? DAN[dan] : datum}</p>
          <Meta
            className="najava__gdje mono"
            stavke={[dan ? datum : null, sat ? null : "Satnica nije objavljena", venue?.name]}
          />
        </div>
        {children}
      </div>
    </article>
  );
}

/** Mala ploča uz rezultat: sljedeća utakmica seniora. */
function MalaSljedeca({ match, ourTeamId }: { match: Match; ourTeamId: number }) {
  const ms = match.kickoffAtUtcMs;
  const sat = ms != null && imaSatnicu(ms) ? formatKickoff(ms).padStart(5, "0") : null;
  const znakovi = sat ? [sat[0], sat[1], sat[3], sat[4]] : ["-", "-", "-", "-"];
  const doma = match.homeTeam?.id === ourTeamId;
  const protivnik = doma ? match.awayTeam : match.homeTeam;

  return (
    <aside className="sljedeca" aria-label="Sljedeća utakmica seniora">
      <p className="sljedeca__lbl mono">Sljedeća · seniori</p>
      <p className="sljedeca__ploca" aria-hidden>
        <span>{znakovi[0]}</span>
        <span>{znakovi[1]}</span>
        <i>:</i>
        <span>{znakovi[2]}</span>
        <span>{znakovi[3]}</span>
      </p>
      {sat && <p className="sr">U {sat}.</p>}
      <Meta
        className="sljedeca__txt"
        stavke={[
          ms != null ? formatDanKratko(ms) : null,
          protivnik ? shortTeamName(protivnik.name) : null,
          doma ? "Doma" : "Gostujemo",
          sat ? null : "Satnica nije objavljena",
        ]}
      />
    </aside>
  );
}

/** Mala ploča uz najavu: zadnji rezultat seniora. */
function MalaZadnja({ match, ourTeamId }: { match: Match; ourTeamId: number }) {
  const { domacin, gost } = imena(match, ourTeamId);
  const golDoma = match.score.home.current ?? 0;
  const golGost = match.score.away.current ?? 0;

  return (
    <aside className="sljedeca" aria-label="Zadnja utakmica seniora">
      <p className="sljedeca__lbl mono">Zadnja · seniori</p>
      <p className="sljedeca__ploca" aria-hidden>
        <span>{golDoma}</span>
        <i>:</i>
        <span>{golGost}</span>
      </p>
      <p className="sljedeca__txt">
        <span className="sr">
          {domacin} {golDoma}, {gost} {golGost}.{" "}
        </span>
        <span aria-hidden>
          {domacin} - {gost}
        </span>
        {match.kickoffAtUtcMs != null && <> · {formatDanKratko(match.kickoffAtUtcMs)}</>}
      </p>
    </aside>
  );
}
