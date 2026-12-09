import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Lista from "@/components/novosti/Lista";
import { NOVOSTI_PO_STRANICI, odlukaStranice, putanjaStranice } from "@/lib/novosti";
import { kazaloNovosti, stranicaNovosti } from "@/lib/stranicaNovosti";

interface Props {
  params: Promise<{ n: string }>;
}

// Statične stranice liste, osvježava ih CMS webhook. Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ n: string }[]> {
  const ukupno = Math.ceil((await kazaloNovosti()).length / NOVOSTI_PO_STRANICI);

  return Array.from({ length: Math.max(ukupno - 1, 0) }, (_, i) => ({ n: String(i + 2) }));
}

async function stranica(params: Props["params"]) {
  const { n } = await params;
  const broj = Number(n);
  const rezultat = Number.isSafeInteger(broj) && broj > 1 ? await stranicaNovosti(broj) : null;

  return { odluka: odlukaStranice(n, rezultat?.totalPages ?? 1), rezultat };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { odluka } = await stranica(params);

  if (odluka.vrsta !== "prikazi") return {};

  const title = `Novosti, stranica ${odluka.broj}`;
  const description = `Starije novosti NK Vrapče, stranica ${odluka.broj}.`;

  return {
    title,
    description,
    alternates: { canonical: putanjaStranice(odluka.broj) },
    openGraph: { type: "website", title: `${title} | NK Vrapče`, description },
    twitter: { card: "summary_large_image", title: `${title} | NK Vrapče`, description },
  };
}

export default async function StranicaNovostiPage({ params }: Props) {
  const { odluka, rezultat } = await stranica(params);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);

  if (odluka.vrsta === "nema" || !rezultat) notFound();

  return <Lista novosti={rezultat.content} broj={odluka.broj} ukupno={rezultat.totalPages} />;
}
