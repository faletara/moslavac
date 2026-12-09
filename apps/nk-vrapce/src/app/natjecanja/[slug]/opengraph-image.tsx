import { idIzSluga } from "@/lib/kanonski";
import { nasPolozaj, nazivNatjecanja, odlukaSlugaNatjecanja } from "@/lib/natjecanje";
import { karticaNatjecanja } from "@/lib/og/kartice";
import { iliSlikaSajta, OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/okvir";
import { oznakaSezone, sezonaIzNaziva } from "@/lib/sezona";
import { idNatjecanjaSezone, natjecanje, podaciNatjecanja } from "@/lib/stranicaNatjecanja";

export const size = OG_SIZE;

export const contentType = OG_CONTENT_TYPE;

export const alt = "NK Vrapče";

// Kao stranica: tablica se osvježi jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

/** Naziv natjecanja, a uz tablicu naše mjesto i bodovi. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return iliSlikaSajta(async () => {
    const id = idIzSluga(slug);
    const n = id == null ? null : await natjecanje(id);

    if (!n || odlukaSlugaNatjecanja(slug, n, await idNatjecanjaSezone()).vrsta === "nema") return null;

    const podaci = await podaciNatjecanja(n);
    const { naziv, kategorija } = nazivNatjecanja(n);
    const pocetak = sezonaIzNaziva(n.name);

    return karticaNatjecanja({
      naziv,
      kategorija,
      sezona: pocetak == null ? null : oznakaSezone(pocetak),
      polozaj: nasPolozaj(podaci.tablica, podaci.ourTeamId),
    });
  });
}
