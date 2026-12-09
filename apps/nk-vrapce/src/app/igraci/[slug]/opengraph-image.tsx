import { odlukaSlugaIgraca } from "@/lib/igrac";
import { karticaIgraca } from "@/lib/og/kartice";
import { iliSlikaSajta, OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/okvir";
import { igrac, podaciIgraca } from "@/lib/stranicaIgraca";
import { idIzSluga } from "@/lib/utakmica";

export const size = OG_SIZE;

export const contentType = OG_CONTENT_TYPE;

export const alt = "NK Vrapče";

// Kao stranica: statistika se osvježi jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

/** Ime, kategorija i brojke prvog natjecanja aktivne sezone. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return iliSlikaSajta(async () => {
    const id = idIzSluga(slug);
    const o = id == null ? null : await igrac(id);

    if (!o || odlukaSlugaIgraca(slug, o).vrsta === "nema") return null;

    const podaci = await podaciIgraca(o);

    if (!podaci) return null;

    const prvi = podaci.profil.blokovi[0] ?? null;

    return karticaIgraca({
      ime: o.ime,
      kategorija: podaci.kadar.naziv,
      natjecanje: prvi && { naziv: prvi.naziv, sezona: prvi.sezona, nastupi: prvi.brojke.nastupi, golovi: prvi.brojke.golovi },
    });
  });
}
