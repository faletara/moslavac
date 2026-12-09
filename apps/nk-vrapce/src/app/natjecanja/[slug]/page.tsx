import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Natjecanje from "@/components/natjecanje/Natjecanje";
import { idIzSluga } from "@/lib/kanonski";
import {
  naslovNatjecanja,
  natjecanjeJsonLd,
  odlukaSlugaNatjecanja,
  opisNatjecanja,
  poveziSProfilima,
  putanjaNatjecanja,
  slugNatjecanja,
} from "@/lib/natjecanje";
import { metaStranice } from "@/lib/seo";
import { BASE_URL } from "@/lib/siteUrl";
import { profiliIgraca } from "@/lib/stranicaIgraca";
import { idNatjecanjaSezone, natjecanje, natjecanjaSezone, podaciNatjecanja } from "@/lib/stranicaNatjecanja";

interface Props {
  params: Promise<{ slug: string }>;
}

// Statična stranica, tablica i utakmice osvježe se jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await natjecanjaSezone()).map((n) => ({ slug: slugNatjecanja(n) }));
}

/** Natjecanje iz adrese i što ruta s njom radi: stranicu ima samo natjecanje aktivne sezone. */
async function odlukaZaSlug(slug: string) {
  const id = idIzSluga(slug);
  const [n, sezona] = await Promise.all([id == null ? null : natjecanje(id), idNatjecanjaSezone()]);

  return { n, odluka: odlukaSlugaNatjecanja(slug, n, sezona) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n, odluka } = await odlukaZaSlug((await params).slug);

  if (!n || odluka.vrsta === "nema") return {};

  return metaStranice({ naslov: naslovNatjecanja(n), opis: opisNatjecanja(n), putanja: putanjaNatjecanja(n) });
}

export default async function NatjecanjePage({ params }: Props) {
  const { n, odluka } = await odlukaZaSlug((await params).slug);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || !n) notFound();

  const podaci = await podaciNatjecanja(n);
  const profili = await profiliIgraca([
    ...podaci.strijelci.map((s) => s.player?.personId),
    ...podaci.kartoni.map((k) => k.personId),
  ]);
  const jsonLd = natjecanjeJsonLd(n, podaci.utakmice, BASE_URL);

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <Natjecanje natjecanje={n} podaci={{ ...podaci, ...poveziSProfilima(podaci, profili) }} />
    </>
  );
}
