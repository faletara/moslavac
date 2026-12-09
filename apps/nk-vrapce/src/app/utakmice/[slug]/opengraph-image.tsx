import { getHnsTeamId } from "@/lib/hns/client";
import { nazivNatjecanja } from "@/lib/natjecanje";
import { karticaKategorije, karticaUtakmice } from "@/lib/og/kartice";
import { iliSlikaSajta, OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/okvir";
import { kategorijaZaSlug } from "@/lib/raspored";
import { naTabliciKategorije } from "@/lib/stranicaNatjecanja";
import { raspored, utakmica } from "@/lib/stranicaUtakmice";
import { idIzSluga } from "@/lib/kanonski";
import { odlukaSlugaUtakmice } from "@/lib/utakmica";

export const size = OG_SIZE;

export const contentType = OG_CONTENT_TYPE;

export const alt = "NK Vrapče";

// Kao stranica: najviše jednom dnevno (ADR 0003). Rezultat uživo na kartici
// smije kasniti, dijeli se uglavnom prije i poslije utakmice. Mora ostati literal.
export const revalidate = 86400;

// Nijedna kartica se ne crta pri buildu, nego prvim zahtjevom: grbovi idu kroz
// vlastitu rutu slika, koja pri buildu ne radi.
export async function generateStaticParams() {
  return [];
}

/** Kartica utakmice ili, za `/utakmice/<kategorija>`, kartica kategorije sa sljedećom utakmicom. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return iliSlikaSajta(async () => {
    const kategorija = kategorijaZaSlug(slug);
    const ourTeamId = Number(await getHnsTeamId());

    if (kategorija) {
      const model = await raspored(kategorija.slug);

      if (!model.kategorije.some((k) => k.slug === kategorija.slug)) return null;

      const sljedeca = model.sljedece[0] ?? null;
      const naTablici = sljedeca ? null : ((await naTabliciKategorije(kategorija.slug).catch(() => []))[0] ?? null);

      return karticaKategorije({
        naziv: kategorija.naziv,
        sezona: model.sezona,
        sljedeca,
        naTablici: naTablici && { liga: nazivNatjecanja(naTablici.natjecanje).naziv, polozaj: naTablici.polozaj },
        ourTeamId,
      });
    }

    const id = idIzSluga(slug);
    const m = id == null ? null : await utakmica(id);

    if (!m || odlukaSlugaUtakmice(slug, m).vrsta === "nema") return null;

    return karticaUtakmice(m, ourTeamId);
  });
}
