import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Natjecanje from "@/components/natjecanje/Natjecanje";
import {
  idIzSluga,
  indeksirati,
  odlukaSlugaNatjecanja,
  punNaziv,
  putanjaNatjecanja,
  slugNatjecanja,
} from "@/lib/natjecanje";
import { oznakaSezone, sezonaIzNaziva } from "@/lib/sezona";
import { aktivnaSezonaKluba, natjecanje, natjecanjaSezone, podaciNatjecanja } from "@/lib/stranicaNatjecanja";

interface Props {
  params: Promise<{ slug: string }>;
}

// Statična stranica, tablica i utakmice osvježe se jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await natjecanjaSezone()).map((n) => ({ slug: slugNatjecanja(n) }));
}

async function natjecanjeZaSlug(slug: string) {
  const id = idIzSluga(slug);

  return id == null ? null : natjecanje(id);
}

function sezonaNatjecanja(naziv: string): string | null {
  const pocetak = sezonaIzNaziva(naziv);

  return pocetak == null ? null : oznakaSezone(pocetak);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const n = await natjecanjeZaSlug(slug);

  if (!n || odlukaSlugaNatjecanja(slug, n).vrsta === "nema") return {};

  const naziv = punNaziv(n);
  const title = `${naziv}: tablica i utakmice`;
  const sezona = sezonaNatjecanja(n.name);
  const description = `${naziv}${sezona ? `, ${sezona.toLocaleLowerCase("hr")}` : ""}: tablica, utakmice, strijelci i kartoni NK Vrapče.`;

  return {
    title,
    description,
    robots: indeksirati(n, await aktivnaSezonaKluba()) ? undefined : { index: false, follow: true },
    alternates: { canonical: putanjaNatjecanja(n) },
    openGraph: { type: "website", title: `${title} | NK Vrapče`, description },
    twitter: { card: "summary_large_image", title: `${title} | NK Vrapče`, description },
  };
}

export default async function NatjecanjePage({ params }: Props) {
  const { slug } = await params;
  const n = await natjecanjeZaSlug(slug);
  const odluka = odlukaSlugaNatjecanja(slug, n);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema" || !n) notFound();

  return <Natjecanje natjecanje={n} podaci={await podaciNatjecanja(n)} />;
}
