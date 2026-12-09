import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Kadar from "@/components/momcad/Kadar";
import { odlukaKategorije } from "@/lib/kadar";
import { breadcrumbKadra, metaKadra } from "@/lib/stranicaKadra";
import { kadarKategorije, kategorijeSezone } from "@/lib/stranicaMomcadi";

interface Props {
  params: Promise<{ kategorija: string }>;
}

// Statična stranica, kadar se osvježi jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ kategorija: string }[]> {
  return (await kategorijeSezone()).filter((k) => k.slug !== "seniori").map((k) => ({ kategorija: k.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const odluka = odlukaKategorije((await params).kategorija, await kategorijeSezone());

  return odluka.vrsta === "prikazi" ? metaKadra(odluka.kategorija) : {};
}

export default async function KategorijaPage({ params }: Props) {
  const kategorije = await kategorijeSezone();
  const odluka = odlukaKategorije((await params).kategorija, kategorije);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);
  if (odluka.vrsta === "nema") notFound();

  const podaci = await kadarKategorije(odluka.kategorija);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbKadra(odluka.kategorija)) }} />
      <Kadar podaci={podaci} kategorije={kategorije} />
    </>
  );
}
