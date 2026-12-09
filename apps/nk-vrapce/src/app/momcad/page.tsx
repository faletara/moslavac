import type { Metadata } from "next";
import Kadar from "@/components/momcad/Kadar";
import { breadcrumbKadra, metaKadra, SENIORI } from "@/lib/stranicaKadra";
import { kadarKategorije, kategorijeSezone } from "@/lib/stranicaMomcadi";

// Statična stranica, kadar se osvježi jednom dnevno (ADR 0003). Mora ostati literal.
export const revalidate = 86400;

async function seniori() {
  const kategorije = await kategorijeSezone();

  return { kategorije, kategorija: kategorije.find((k) => k.slug === "seniori") ?? SENIORI };
}

export async function generateMetadata(): Promise<Metadata> {
  return metaKadra((await seniori()).kategorija);
}

export default async function MomcadPage() {
  const { kategorije, kategorija } = await seniori();
  const podaci = await kadarKategorije(kategorija);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbKadra(kategorija)) }} />
      <Kadar podaci={podaci} kategorije={kategorije} />
    </>
  );
}
