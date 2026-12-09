import { formatDatum } from "@/lib/format";
import { getHnsTeamId } from "@/lib/hns/client";
import { odlukaSlugaNovosti } from "@/lib/novosti";
import { karticaNovosti, karticaUtakmice } from "@/lib/og/kartice";
import { iliSlikaSajta, OG_SIZE, slikaSajta, uJpeg } from "@/lib/og/okvir";
import { novostZaAdresu } from "@/lib/stranicaNovosti";
import { utakmica } from "@/lib/stranicaUtakmice";

export const size = OG_SIZE;

// JPEG, ne PNG: s fotografijom PNG naraste preko granice pregleda u WhatsAppu.
export const contentType = "image/jpeg";

export const alt = "NK Vrapče";

// Kao članak: izmjenu u CMS-u donosi webhook, inače jednom dnevno. Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

/**
 * Članak o utakmici (`sourceMatchId`) dijeli se kao kartica utakmice s
 * naslovom članka; ostale novosti kao naslovna slika s naslovom na traci.
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const slika = await iliSlikaSajta(async () => {
    const n = await novostZaAdresu(slug);

    if (!n || odlukaSlugaNovosti(slug, n).vrsta !== "prikazi") return null;

    if (n.sourceMatchId != null) {
      // HNS koji zakaže ne ruši karticu: članak ostaje kartica novosti.
      const [m, teamId] = await Promise.all([utakmica(n.sourceMatchId).catch(() => null), getHnsTeamId()]);

      if (m?.id === n.sourceMatchId) return karticaUtakmice(m, Number(teamId), n.title);
    }

    const ms = Date.parse(n.date);

    return karticaNovosti({ naslov: n.title, datum: Number.isNaN(ms) ? null : formatDatum(ms), slika: n.thumbnailPath });
  });

  // Satori pukne tek pri čitanju slike, a JPEG je čita cijelu: tu se još stigne na sliku sajta.
  return uJpeg(slika).catch(async () => uJpeg(await slikaSajta()));
}
