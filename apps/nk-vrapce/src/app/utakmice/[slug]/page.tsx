import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getScorers } from "@/lib/helpers/events";
import { calledOffLabel } from "@/lib/hns/matchStatus";
import { getTenant } from "@/lib/payload/getTenant";
import { formatDatum, formatKickoff, formatRound, imaSatnicu, shortTeamName } from "@/lib/format";
import { BASE_URL } from "@/lib/siteUrl";
import { podaciUtakmice, utakmica, utakmiceSezone } from "@/lib/stranicaUtakmice";
import {
  breadcrumbJsonLd,
  idIzSluga,
  odlukaSluga,
  putanjaUtakmice,
  slugUtakmice,
  sportsEventJsonLd,
  stanjeUtakmice,
  taboviUtakmice,
  tijekPoFazama,
  type TabUtakmice,
} from "@/lib/utakmica";
import type { Match, MatchEvent, TeamLineup } from "@/types/hns";

/*
 * Kostur pregleda utakmice: sav sadržaj u semantičkom HTML-u, bez konačnog
 * izgleda (dizajn još nije odobren). Paneli su svi u HTML-u, a tab iz hasha.
 */

interface Props {
  params: Promise<{ slug: string }>;
}

// Statična stranica: rezultat uživo stiže preko LiveMatch rute (ADR 0003), pa
// se HTML renderira najviše jednom dnevno. Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const sezona = await utakmiceSezone();

  return sezona.filter((m) => m.id != null && m.allowDetail !== false).map((m) => ({ slug: slugUtakmice(m) }));
}

async function utakmicaZaSlug(slug: string): Promise<Match | null> {
  const id = idIzSluga(slug);

  return id == null ? null : utakmica(id);
}

function naslov(m: Match): string {
  const domacin = m.homeTeam ? shortTeamName(m.homeTeam.name) : "Domaćin";
  const gost = m.awayTeam ? shortTeamName(m.awayTeam.name) : "Gost";
  const { home, away } = m.score;

  return stanjeUtakmice(m) === "pregled" && home.current != null && away.current != null
    ? `${domacin} ${home.current}:${away.current} ${gost}`
    : `${domacin} - ${gost}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const m = await utakmicaZaSlug(slug);

  if (!m || odlukaSluga(slug, m).vrsta === "nema") return {};

  const title = naslov(m);
  const description = [
    m.competition?.name.trim(),
    m.kickoffAtUtcMs != null ? formatDatum(m.kickoffAtUtcMs) : null,
    m.facility?.name,
  ]
    .filter(Boolean)
    .join(", ");

  return {
    title,
    description,
    alternates: { canonical: putanjaUtakmice(m) },
    openGraph: { type: "website", title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

const NAZIV_TABA: Record<TabUtakmice, string> = {
  najava: "Najava",
  tijek: "Tijek",
  postave: "Postave",
  tablica: "Tablica",
  pregled: "Pregled",
};

function minuta(d: MatchEvent): string {
  return d.displayMinute ?? (d.minute != null ? `${d.minute}'` : "");
}

function Rezultat({ m }: { m: Match }) {
  const { home, away } = m.score;

  if (home.current == null || away.current == null) return null;

  return (
    <dl>
      <dt>Rezultat</dt>
      <dd>
        {home.current}:{away.current}
      </dd>
      {home.half != null && away.half != null && (
        <>
          <dt>Poluvrijeme</dt>
          <dd>
            {home.half}:{away.half}
          </dd>
        </>
      )}
      {home.extra != null && away.extra != null && (
        <>
          <dt>Nakon produžetaka</dt>
          <dd>
            {home.extra}:{away.extra}
          </dd>
        </>
      )}
      {home.penalties != null && away.penalties != null && (
        <>
          <dt>Jedanaesterci</dt>
          <dd>
            {home.penalties}:{away.penalties}
          </dd>
        </>
      )}
    </dl>
  );
}

function Strijelci({ dogadaji, m }: { dogadaji: MatchEvent[]; m: Match }) {
  const strijelci = getScorers(dogadaji);

  if (strijelci.home.length + strijelci.away.length === 0) return null;

  return (
    <section aria-labelledby="strijelci">
      <h3 id="strijelci">Strijelci</h3>
      {(["home", "away"] as const).map((strana) => (
        <ul key={strana} aria-label={(strana === "home" ? m.homeTeam : m.awayTeam)?.name}>
          {strijelci[strana].map((s) => (
            <li key={s.name}>
              {s.name}{" "}
              {s.goals
                .map((g) => `${g.minute}'${g.isMissedPenalty ? " (promašen 11 m)" : g.isPenalty ? " (11 m)" : ""}`)
                .join(", ")}
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}

function Kartoni({ dogadaji }: { dogadaji: MatchEvent[] }) {
  const kartoni = dogadaji.filter((d) => d.kind === "yellow" || d.kind === "red");

  if (kartoni.length === 0) return null;

  return (
    <section aria-labelledby="kartoni">
      <h3 id="kartoni">Kartoni</h3>
      <ul>
        {kartoni.map((d, i) => (
          <li key={d.id ?? i}>
            {minuta(d)} {d.kind === "red" ? "Crveni" : "Žuti"} karton: {d.player?.name ?? d.teamOfficial?.name ?? ""}
            {d.club ? ` (${shortTeamName(d.club.name)})` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tijek({ dogadaji }: { dogadaji: MatchEvent[] }) {
  // HNS bilježi i početak i kraj faze kao događaj bez naziva i igrača; faza ih već nosi.
  const opisani = dogadaji.filter((d) => d.type.name.trim() || d.player);

  return tijekPoFazama(opisani).map((faza, i) => (
    <section key={`${faza.faza}-${i}`} aria-label={faza.faza ?? "Događaji"}>
      {faza.faza && <h3>{faza.faza}</h3>}
      <ol>
        {faza.dogadaji.map((d, j) => (
          <li key={d.id ?? j}>
            {minuta(d)} {d.type.name}
            {d.player ? `: ${d.player.name}` : ""}
            {d.kind === "sub" && d.secondaryPlayer ? ` za ${d.secondaryPlayer.name}` : ""}
            {d.club ? ` (${shortTeamName(d.club.name)})` : ""}
          </li>
        ))}
      </ol>
    </section>
  ));
}

function Postava({ naziv, postava }: { naziv: string; postava: TeamLineup | null }) {
  if (!postava || postava.players.length === 0) return null;

  const igrac = (p: TeamLineup["players"][number]) => (
    <li key={p.personId ?? p.name}>
      {p.shirtNumber != null ? `${p.shirtNumber} ` : ""}
      {p.name}
      {p.captain ? " (K)" : ""}
    </li>
  );

  return (
    <section aria-label={naziv}>
      <h3>{naziv}</h3>
      {postava.formation && <p>Formacija {postava.formation}</p>}
      <ol>{postava.players.filter((p) => p.starting).map(igrac)}</ol>
      <h4>Zamjene</h4>
      <ol>{postava.players.filter((p) => !p.starting).map(igrac)}</ol>
    </section>
  );
}

function Veza({ m, rel }: { m: Match | null; rel: "Prethodna" | "Sljedeća" }) {
  if (!m) return null;

  return (
    <li>
      {rel} utakmica:{" "}
      <Link href={putanjaUtakmice(m)} prefetch={false}>
        {naslov(m)}
        {m.kickoffAtUtcMs != null ? `, ${formatDatum(m.kickoffAtUtcMs)}` : ""}
      </Link>
    </li>
  );
}

export default async function UtakmicaPage({ params }: Props) {
  const { slug } = await params;
  const m = await utakmicaZaSlug(slug);
  const odluka = odlukaSluga(slug, m);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || m?.id == null) notFound();

  const [podaci, tenant] = await Promise.all([podaciUtakmice({ ...m, id: m.id }), getTenant()]);
  const { dogadaji, postave, info, tablica, prethodna, sljedeca, novost } = podaci;
  const stanje = stanjeUtakmice(m);
  const { tabovi, zadani, traka } = taboviUtakmice({
    stanje,
    imaDogadaje: dogadaji.length > 0,
    pratiDogadaje: m.showEvents,
    imaPostave: Boolean(postave?.home?.players.length || postave?.away?.players.length),
    imaTablicu: tablica.length > 0,
  });
  const jsonLd = [sportsEventJsonLd(m, { baseUrl: BASE_URL, klub: tenant.displayName }), breadcrumbJsonLd(m, BASE_URL)];
  const domacin = m.homeTeam?.name ?? "Domaćin";
  const gost = m.awayTeam?.name ?? "Gost";
  const suci = info?.officials ?? [];
  const otkazano = calledOffLabel(m);

  return (
    <article className="omot" data-stanje={stanje} data-zadani-tab={zadani}>
      {jsonLd.map(
        (node, i) =>
          node && (
            <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }} />
          ),
      )}

      <header>
        <p>
          {[m.competition?.name.trim(), formatRound(m.round)].filter(Boolean).join(", ")}
        </p>
        <h1>
          {domacin} - {gost}
        </h1>
        {m.kickoffAtUtcMs != null && (
          <p>
            <time dateTime={new Date(m.kickoffAtUtcMs).toISOString()}>
              {formatDatum(m.kickoffAtUtcMs)}
              {imaSatnicu(m.kickoffAtUtcMs) ? ` ${formatKickoff(m.kickoffAtUtcMs)}` : ""}
            </time>
          </p>
        )}
        {otkazano && <p>{otkazano}</p>}
        {m.score.home.current != null && m.score.away.current != null && (
          <p aria-label={`Rezultat ${m.score.home.current}:${m.score.away.current}`}>
            {m.score.home.current}:{m.score.away.current}
          </p>
        )}
      </header>

      {traka && (
        <nav aria-label="Dijelovi utakmice">
          <ul>
            {tabovi.map((tab) => (
              <li key={tab}>
                <a href={`#${tab}`} aria-current={tab === zadani ? "true" : undefined}>
                  {NAZIV_TABA[tab]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {tabovi.includes("najava") && (
        <section id="najava" aria-labelledby="najava-naslov">
          <h2 id="najava-naslov">Najava</h2>
          {m.facility && (
            <p>
              {m.facility.name}
              {m.facility.address ? `, ${m.facility.address}` : ""}
              {m.facility.place ? `, ${m.facility.place}` : ""}
            </p>
          )}
        </section>
      )}

      {tabovi.includes("tijek") && (
        <section id="tijek" aria-labelledby="tijek-naslov">
          <h2 id="tijek-naslov">Tijek</h2>
          <Tijek dogadaji={dogadaji} />
        </section>
      )}

      {tabovi.includes("postave") && (
        <section id="postave" aria-labelledby="postave-naslov">
          <h2 id="postave-naslov">Postave</h2>
          <Postava naziv={domacin} postava={postave?.home ?? null} />
          <Postava naziv={gost} postava={postave?.away ?? null} />
        </section>
      )}

      {tabovi.includes("tablica") && (
        <section id="tablica" aria-labelledby="tablica-naslov">
          <h2 id="tablica-naslov">Tablica</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Klub</th>
                <th scope="col">Ut</th>
                <th scope="col">GR</th>
                <th scope="col">Bod</th>
              </tr>
            </thead>
            <tbody>
              {tablica.map((r) => {
                const nas = r.team?.id != null && (r.team.id === m.homeTeam?.id || r.team.id === m.awayTeam?.id);

                return (
                  <tr key={r.team?.id ?? r.position} aria-current={nas ? "true" : undefined}>
                    <td>{r.position}</td>
                    <th scope="row">{r.team ? shortTeamName(r.team.name) : ""}</th>
                    <td>{r.played}</td>
                    <td>{r.goalsFor - r.goalsAgainst}</td>
                    <td>{r.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {tabovi.includes("pregled") && (
        <section id="pregled" aria-labelledby="pregled-naslov">
          <h2 id="pregled-naslov">Pregled</h2>
          <Rezultat m={m} />
          <Strijelci dogadaji={dogadaji} m={m} />
          <Kartoni dogadaji={dogadaji} />
          {dogadaji.length > 0 && !tabovi.includes("tijek") && <Tijek dogadaji={dogadaji} />}
          <dl>
            {suci.length > 0 && (
              <>
                <dt>Suci</dt>
                {suci.map((s) => (
                  <dd key={s.personId ?? s.name}>
                    {s.name}
                    {s.role ? ` (${s.role})` : ""}
                  </dd>
                ))}
              </>
            )}
            {m.attendance != null && m.attendance > 0 && (
              <>
                <dt>Gledatelja</dt>
                <dd>{m.attendance}</dd>
              </>
            )}
            {m.facility && (
              <>
                <dt>Igralište</dt>
                <dd>
                  {m.facility.name}
                  {m.facility.place ? `, ${m.facility.place}` : ""}
                </dd>
              </>
            )}
          </dl>
        </section>
      )}

      {(prethodna || sljedeca || novost) && (
        <footer>
          <ul>
            <Veza m={prethodna} rel="Prethodna" />
            <Veza m={sljedeca} rel="Sljedeća" />
            {novost && (
              <li>
                Novost:{" "}
                <Link href={`/novosti/${novost.slug}`} prefetch={false}>
                  {novost.title}
                </Link>
              </li>
            )}
          </ul>
        </footer>
      )}
    </article>
  );
}
