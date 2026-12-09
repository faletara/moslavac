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
import { idIzSluga } from "@/lib/kanonski";
import { kategorijaUtakmice, kategorijaZaSlug, putanjaRasporeda } from "@/lib/raspored";
import { metaStranice } from "@/lib/seo";
import { BASE_URL } from "@/lib/siteUrl";
import { profiliIgraca } from "@/lib/stranicaIgraca";
import { idNatjecanjaSezone } from "@/lib/stranicaNatjecanja";
import {
  podaciUtakmice,
  raspored,
  utakmica,
  utakmiceSezone,
} from "@/lib/stranicaUtakmice";
import {
  breadcrumbJsonLd,
  indeksiratiUtakmicu,
  naslovUtakmice,
  odlukaSlugaUtakmice,
  opisUtakmice,
  putanjaUtakmice,
  slugUtakmice,
  sportsEventJsonLd,
  stanjeUtakmice,
  taboviUtakmice,
} from "@/lib/utakmica";
import type { Lineups, Match, MatchEvent } from "@/types/hns";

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

/** Naši igrači iz postava i događaja utakmice; poveznicu dobivaju samo oni s profilom. */
function nasiIgraci(m: Match, ourTeamId: number, postave: Lineups | null, dogadaji: MatchEvent[]): (number | null)[] {
  const strana = m.homeTeam?.id === ourTeamId ? "home" : m.awayTeam?.id === ourTeamId ? "away" : null;

  if (!strana) return [];

  return [
    ...(postave?.[strana]?.players ?? []).map((p) => p.personId),
    ...dogadaji.filter((d) => d.side === strana).flatMap((d) => [d.player?.personId ?? null, d.secondaryPlayer?.personId ?? null]),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  if (kategorijaZaSlug(slug)) {
    const kategorija = await kategorijaSezone(slug);

    return kategorija ? metadataRasporeda(kategorija) : {};
  }

  const m = await utakmicaZaSlug(slug);

  if (!m || odlukaSlugaUtakmice(slug, m).vrsta === "nema") return {};

  return metaStranice({
    naslov: naslovUtakmice(m),
    opis: opisUtakmice(m),
    putanja: putanjaUtakmice(m),
    indeksirati: indeksiratiUtakmicu(m, await idNatjecanjaSezone()),
  });
}

export default async function UtakmicaPage({ params }: Props) {
  const { slug } = await params;

  if (kategorijaZaSlug(slug)) {
    const kategorija = await kategorijaSezone(slug);

    if (!kategorija) notFound();

    return <StranicaRasporeda kategorija={kategorija} />;
  }

  const m = await utakmicaZaSlug(slug);
  const odluka = odlukaSlugaUtakmice(slug, m);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || m?.id == null) notFound();

  const [podaci, tenant, teamId, { kategorije }] = await Promise.all([
    podaciUtakmice({ ...m, id: m.id }),
    getTenant(),
    getHnsTeamId(),
    raspored(null),
  ]);
  const ourTeamId = Number(teamId);
  const { dogadaji, postave, info, tablica, prethodna, sljedeca, novost, h2h } =
    podaci;
  const profili = await profiliIgraca(nasiIgraci(m, ourTeamId, postave, dogadaji));
  const kategorija = kategorijaUtakmice(m);
  const mrvicaKategorije =
    kategorija && kategorije.some((k) => k.slug === kategorija.slug)
      ? { naziv: kategorija.naziv, putanja: putanjaRasporeda(kategorija) }
      : null;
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
    breadcrumbJsonLd(m, BASE_URL, mrvicaKategorije),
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
          <Tijek m={m} dogadaji={dogadaji} ourTeamId={ourTeamId} profili={profili} />
        </Panel>
        <Panel tab="postave" traka={traka}>
          <Postave
            m={m}
            postave={postave}
            dogadaji={dogadaji}
            ourTeamId={ourTeamId}
            profili={profili}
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
