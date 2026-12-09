import Link from "next/link";
import Crest from "@/components/home/Crest";
import Meta from "@/components/home/Meta";
import {
  competitionLabel,
  formatDatum,
  formatKickoff,
  formatRound,
  imaSatnicu,
  shortTeamName,
} from "@/lib/format";
import type { UtakmicaClanka } from "@/lib/novosti";
import { natpisStanja, stanjeUtakmice } from "@/lib/utakmica";
import type { Team } from "@/types/hns";

function Ime({ team, ourTeamId }: { team: Team | null; ourTeamId: number }) {
  return (
    <span className={`kut__ime${team?.id === ourTeamId ? " mi" : ""}`}>
      {team ? shortTeamName(team.name) : "?"}
    </span>
  );
}

/**
 * Kartica utakmice na kraju članka, kao Athletic "Related match":
 * natjecanje, grbovi, rezultat (ili satnica), dan i igralište, i link na
 * cijelu utakmicu.
 */
export default function KarticaUtakmice({ u, ourTeamId }: { u: UtakmicaClanka; ourTeamId: number }) {
  const m = u.utakmica;
  const label = competitionLabel(m.competition?.name ?? "");
  const stanje = stanjeUtakmice(m);
  const { home, away } = m.score;
  const igrano = (stanje === "pregled" || stanje === "uzivo") && home.current != null && away.current != null;
  const ms = m.kickoffAtUtcMs;
  const sat = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;

  const opis = igrano
    ? `${m.homeTeam?.name ?? "Domaćin"} ${home.current}:${away.current} ${m.awayTeam?.name ?? "Gost"}`
    : `${m.homeTeam?.name ?? "Domaćin"} - ${m.awayTeam?.name ?? "Gost"}`;

  return (
    <section className="kut" aria-labelledby="kut-naslov">
      <h2 className="kut__naslov" id="kut-naslov">
        Utakmica
      </h2>
      <div className="kut__karta">
        <div className="kut__vrh">
          <span className="oznaka kut__kategorija">{label.category}</span>
          <Meta className="kut__natjecanje" stavke={[label.competition, formatRound(m.round)]} />
        </div>
        <p className="sr">{opis}</p>
        <div className="kut__par" aria-hidden>
          <span className="kut__tim kut__tim--d">
            <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={56} />
            <Ime team={m.homeTeam} ourTeamId={ourTeamId} />
          </span>
          <span className={`kut__rez${igrano ? "" : " kut__rez--sat"}`}>
            {igrano ? (
              <>
                {home.current}
                <i>:</i>
                {away.current}
              </>
            ) : (
              (sat ?? "-")
            )}
          </span>
          <span className="kut__tim kut__tim--g">
            <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={56} />
            <Ime team={m.awayTeam} ourTeamId={ourTeamId} />
          </span>
        </div>
        <Meta
          className="kut__meta mono"
          stavke={[
            natpisStanja(m),
            ms != null ? formatDatum(ms) : null,
            igrano ? sat : null,
            m.facility ? [m.facility.name, m.facility.place].filter(Boolean).join(", ") : null,
          ]}
        />
        {u.putanja && (
          <Link href={u.putanja} className="gumb kut__gumb" prefetch={false}>
            Otvori utakmicu
            <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </section>
  );
}
