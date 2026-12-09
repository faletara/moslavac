import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import StranicaRasporeda, { metadataRasporeda } from "@/components/raspored/Stranica";
import Centar from "@/components/utakmica/Centar";
import Heroj, { Mini } from "@/components/utakmica/Heroj";
import {
  Najava,
  Panel,
  Postave,
  Tablica,
  Tijek,
  Zapisnik,
} from "@/components/utakmica/Paneli";
import Strana from "@/components/utakmica/Strana";
import Uzivo from "@/components/utakmica/Uzivo";
import { getHnsTeamId } from "@/lib/hns/client";
import { toLiveMatch } from "@/lib/hns/matches";
import { getTenant } from "@/lib/payload/getTenant";
import { formatDatum, shortTeamName } from "@/lib/format";
import { kategorijaUtakmice, kategorijaZaSlug } from "@/lib/raspored";
import { BASE_URL } from "@/lib/siteUrl";
import {
  podaciUtakmice,
  raspored,
  utakmica,
  utakmiceSezone,
} from "@/lib/stranicaUtakmice";
import {
  breadcrumbJsonLd,
  idIzSluga,
  odlukaSluga,
  putanjaUtakmice,
  slugUtakmice,
  sportsEventJsonLd,
  stanjeUtakmice,
  taboviUtakmice,
} from "@/lib/utakmica";
import type { Match } from "@/types/hns";

interface Props {
  params: Promise<{ slug: string }>;
}

// Statična stranica: rezultat uživo stiže preko LiveMatch rute (ADR 0003), pa
// se HTML renderira najviše jednom dnevno. Mora ostati literal.
export const revalidate = 86400;

/**
 * Jedan dinamički segment nosi dvije vrste stranica: kategoriju
 * (`/utakmice/juniori`, slug nikad ne završava brojem) i utakmicu
 * (`/utakmice/vrapce-tresnjevka-2026-12-06-114648775`, HNS id na kraju).
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const [sezona, { kategorije }] = await Promise.all([
    utakmiceSezone(),
    raspored(null),
  ]);

  return [
    ...kategorije.map((k) => ({ slug: k.slug })),
    ...sezona
      .filter((m) => m.id != null && m.allowDetail !== false)
      .map((m) => ({ slug: slugUtakmice(m) })),
  ];
}

/** Kategorija sa stranicom: poznat uzrast koji u aktivnoj sezoni ima utakmice. */
async function kategorijaSezone(slug: string) {
  const kategorija = kategorijaZaSlug(slug);

  if (!kategorija) return null;

  const { kategorije } = await raspored(null);

  return kategorije.some((k) => k.slug === slug) ? kategorija : null;
}

async function utakmicaZaSlug(slug: string): Promise<Match | null> {
  const id = idIzSluga(slug);

  return id == null ? null : utakmica(id);
}

function naslov(m: Match): string {
  const domacin = m.homeTeam ? shortTeamName(m.homeTeam.name) : "Domaćin";
  const gost = m.awayTeam ? shortTeamName(m.awayTeam.name) : "Gost";
  const { home, away } = m.score;

  return stanjeUtakmice(m) === "pregled" &&
    home.current != null &&
    away.current != null
    ? `${domacin} ${home.current}:${away.current} ${gost}`
    : `${domacin} - ${gost}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  if (kategorijaZaSlug(slug)) {
    const kategorija = await kategorijaSezone(slug);

    return kategorija ? metadataRasporeda(kategorija) : {};
  }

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

export default async function UtakmicaPage({ params }: Props) {
  const { slug } = await params;

  if (kategorijaZaSlug(slug)) {
    const kategorija = await kategorijaSezone(slug);

    if (!kategorija) notFound();

    return <StranicaRasporeda kategorija={kategorija} />;
  }

  const m = await utakmicaZaSlug(slug);
  const odluka = odlukaSluga(slug, m);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || m?.id == null) notFound();

  const [podaci, tenant, teamId] = await Promise.all([
    podaciUtakmice({ ...m, id: m.id }),
    getTenant(),
    getHnsTeamId(),
  ]);
  const ourTeamId = Number(teamId);
  const { dogadaji, postave, info, tablica, prethodna, sljedeca, novost, h2h } =
    podaci;
  const stanje = stanjeUtakmice(m);
  const taboviServera = taboviUtakmice({
    stanje,
    imaPostave: Boolean(
      postave?.home?.players.length || postave?.away?.players.length,
    ),
    imaTablicu: tablica.length > 0,
  });
  const { tabovi, zadani, traka } = taboviServera;
  const jsonLd = [
    sportsEventJsonLd(m, { baseUrl: BASE_URL, klub: tenant.displayName }),
    breadcrumbJsonLd(m, BASE_URL),
  ];
  const suci = info?.officials ?? [];

  return (
    <Uzivo
      m={m}
      pocetno={toLiveMatch({
        matchId: m.id,
        match: m,
        events: dogadaji,
        lineups: postave,
      })}
      tabovi={taboviServera}
    >
      {jsonLd.map(
        (node, i) =>
          node && (
            <script
              key={i}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }}
            />
          ),
      )}

      <Heroj m={m} stanje={stanje} dogadaji={dogadaji} ourTeamId={ourTeamId} />

      <Centar
        tabovi={tabovi}
        zadani={zadani}
        traka={traka}
        mini={<Mini m={m} stanje={stanje} ourTeamId={ourTeamId} />}
        strana={
          <Strana
            zapisnik={
              <Zapisnik m={m} dogadaji={dogadaji} suci={suci} novost={novost} />
            }
            prethodna={prethodna}
            sljedeca={sljedeca}
            kategorija={kategorijaUtakmice(m)}
            ourTeamId={ourTeamId}
          />
        }
      >
        {tabovi.includes("najava") && (
          <Panel tab="najava" traka={traka}>
            <Najava m={m} tablica={tablica} h2h={h2h} ourTeamId={ourTeamId} />
          </Panel>
        )}
        {/* Tijek i Postave mogu stići uživo; Panel sam zna postoji li tab. */}
        <Panel tab="tijek" traka={traka}>
          <Tijek m={m} dogadaji={dogadaji} ourTeamId={ourTeamId} />
        </Panel>
        <Panel tab="postave" traka={traka}>
          <Postave
            m={m}
            postave={postave}
            dogadaji={dogadaji}
            ourTeamId={ourTeamId}
          />
        </Panel>
        {tabovi.includes("tablica") && (
          <Panel tab="tablica" traka={traka}>
            <Tablica m={m} tablica={tablica} ourTeamId={ourTeamId} />
          </Panel>
        )}
      </Centar>
    </Uzivo>
  );
}
