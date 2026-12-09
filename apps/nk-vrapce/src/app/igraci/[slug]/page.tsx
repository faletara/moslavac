import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Igrac from "@/components/igrac/Igrac";
import { getTenant } from "@/lib/payload/getTenant";
import { breadcrumbIgraca, odlukaSlugaIgraca, personJsonLd, putanjaIgraca } from "@/lib/igrac";
import { BASE_URL } from "@/lib/siteUrl";
import { igrac, podaciIgraca } from "@/lib/stranicaIgraca";
import { profiliSezone } from "@/lib/stranicaMomcadi";
import { idIzSluga } from "@/lib/utakmica";

interface Props {
  params: Promise<{ slug: string }>;
}

// Statična stranica, statistika se osvježi jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await profiliSezone()).map((p) => ({ slug: p.putanja.split("/").at(-1)! }));
}

async function igracZaSlug(slug: string) {
  const id = idIzSluga(slug);

  return id == null ? null : igrac(id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const o = await igracZaSlug(slug);

  if (!o || odlukaSlugaIgraca(slug, o).vrsta === "nema") return {};

  const podaci = await podaciIgraca(o);

  if (!podaci) return {};

  const prvi = podaci.profil.blokovi[0];
  const title = `${o.ime}: nastupi, golovi i minute`;
  const description = prvi
    ? `${o.ime}, ${prvi.kategorija.toLocaleLowerCase("hr")} NK Vrapče: nastupi, minute, golovi i kartoni po natjecanjima, sa svim utakmicama.`
    : `${o.ime}, igrač NK Vrapče: nastupi, golovi i kartoni po natjecanjima.`;

  return {
    title,
    description,
    // indeksira se igrač koji je nastupio u aktivnoj sezoni
    robots: prvi ? undefined : { index: false, follow: true },
    alternates: { canonical: putanjaIgraca(o) },
    openGraph: { type: "profile", title: `${title} | NK Vrapče`, description, images: podaci.fotka ? [podaci.fotka] : undefined },
    twitter: { card: "summary_large_image", title: `${title} | NK Vrapče`, description },
  };
}

export default async function IgracPage({ params }: Props) {
  const { slug } = await params;
  const o = await igracZaSlug(slug);
  const odluka = odlukaSlugaIgraca(slug, o);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || !o) notFound();

  const [podaci, tenant] = await Promise.all([podaciIgraca(o), getTenant()]);

  if (!podaci) notFound();

  const jsonLd = [
    personJsonLd(o, { baseUrl: BASE_URL, klub: tenant.displayName, fotka: podaci.fotka }),
    breadcrumbIgraca(o, podaci.kadar, BASE_URL),
  ];

  return <Igrac igrac={o} podaci={podaci} jsonLd={jsonLd} />;
}
