import { nazivNatjecanja } from "@/lib/natjecanje";
import Crest from "@/components/home/Crest";
import Meta from "@/components/home/Meta";
import {
  competitionLabel,
  dodatakRezultata,
  formatKickoff,
  formatMatchDay,
  formatRound,
  imaSatnicu,
  ISHOD,
  shortTeamName,
  zagrebDate,
} from "@/lib/format";
import { calledOffLabel, liveMinute } from "@/lib/hns/matchStatus";
import { nasIshod } from "@/lib/natjecanje";
import { putanjaUtakmice, stanjeUtakmice } from "@/lib/utakmica";
import type { Match, Team } from "@/types/hns";
import Dodatak from "@/components/zajednicko/Dodatak";

export function ime(team: Team | null): string {
  return team ? shortTeamName(team.name) : "?";
}

/** Oznaka kategorije; sve kategorije imaju istu boju, razlikuje ih naziv. */
export const KLASA_KATEGORIJE = "oznaka oznaka--uzrast";

/** "13/12" */
function datumBroj(ms: number): string {
  const d = zagrebDate(ms);

  return `${d.day}. ${d.month}.`;
}

/** Nema satnice: utakmica još nije odigrana ni otkazana, a HNS je upisao samo dan. */
export function bezSatnice(m: Match): boolean {
  const ms = m.kickoffAtUtcMs;

  return stanjeUtakmice(m) === "najava" && !calledOffLabel(m) && (ms == null || !imaSatnicu(ms));
}

/**
 * Red popisa. Na mobitelu jedan sitni red (datum, kategorija, liga, kolo,
 * doma/gosti) pa grb · rezultat ili satnica · grb; na desktopu datum je
 * veliki broj lijevo. Cijeli red je poveznica na utakmicu. Isti red crta i
 * server i otok uživo (`RedUzivo`).
 */
export default function Red({ m, svi, ourTeamId }: { m: Match; svi: boolean; ourTeamId: number }) {
  const label = competitionLabel(m.competition?.name ?? "");
  const ms = m.kickoffAtUtcMs;
  const stanje = stanjeUtakmice(m);
  const otkazano = calledOffLabel(m);
  const ishod = nasIshod(m, ourTeamId);
  const { home, away } = m.score;
  const igrano = (stanje === "pregled" || stanje === "uzivo") && home.current != null && away.current != null;
  const dodatak = igrano ? dodatakRezultata(m.score) : null;
  const satnica = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;
  const doma = m.homeTeam?.id === ourTeamId;
  const dan = ms != null ? formatMatchDay(ms).split(",")[0] : null;
  const sadrzaj = (
    <>
      <span className="red__datum" aria-hidden>
        <span className={`red__broj${ms == null ? " red__broj--bez" : ""}`}>{ms != null ? datumBroj(ms) : "–"}</span>
        {dan && <span className="red__dan mono">{dan}</span>}
      </span>
      <span className="red__meta">
        <span className="red__mdatum">{ms != null ? `${dan} ${datumBroj(ms)}` : "Termin nije objavljen"}</span>
        {svi && <span className={KLASA_KATEGORIJE}>{label.category}</span>}
        <Meta
          className="red__liga"
          stavke={[doma ? "Doma" : "Gosti", m.competition ? nazivNatjecanja(m.competition).naziv : label.competition, formatRound(m.round), m.facility?.name]}
        />
      </span>
      <span className="red__par">
        <span className={`red__tim red__tim--d${doma ? " mi" : ""}`}>
          <span className="red__ime">{ime(m.homeTeam)}</span>
          <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={36} />
        </span>
        {otkazano ? (
          <span className="red__sred red__sred--otkazano">{otkazano}</span>
        ) : igrano ? (
          <span className={`red__sred red__sred--rez${stanje === "uzivo" ? " red__sred--uzivo" : ""}`}>
            {home.current}
            <i>:</i>
            {away.current}
            {dodatak && <small className="red__dodatak"><Dodatak tekst={dodatak} /></small>}
          </span>
        ) : satnica ? (
          <span className="red__sred red__sred--sat">{satnica}</span>
        ) : (
          <span className="red__sred red__sred--bez">
            <span aria-hidden>–:–</span>
            <span className="sr">Satnica nije objavljena</span>
          </span>
        )}
        <span className={`red__tim red__tim--g${!doma && m.awayTeam?.id === ourTeamId ? " mi" : ""}`}>
          <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={36} />
          <span className="red__ime">{ime(m.awayTeam)}</span>
        </span>
      </span>
      <span className="red__ishod">
        {ishod ? (
          <span className={`red__pil forma__k--${ISHOD[ishod].slovo}`} title={ISHOD[ishod].rijec}>
            <span aria-hidden>{ISHOD[ishod].slovo}</span>
            <span className="sr">{ISHOD[ishod].rijec}</span>
          </span>
        ) : stanje === "uzivo" ? (
          <span className="red__uzivo">
            <i aria-hidden />
            <span className="sr">Uživo </span>
            {liveMinute(m) ?? "Uživo"}
          </span>
        ) : null}
      </span>
    </>
  );
  const klasa = `red red--${stanje}`;

  // Običan <a>, ne <Link>: stotine redova kao klijentske komponente koče hidrataciju na mobitelu.
  return m.allowDetail !== false && m.id != null ? (
    <a className={klasa} href={putanjaUtakmice(m)}>
      {sadrzaj}
    </a>
  ) : (
    <div className={klasa}>{sadrzaj}</div>
  );
}
