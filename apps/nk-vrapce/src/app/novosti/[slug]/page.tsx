import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Clanak from "@/components/novosti/Clanak";
import { naslovVijesti } from "@/lib/format";
import { htmlToMetaDescription } from "@/lib/helpers/text";
import { odlukaSlugaNovosti, putanjaNovosti, slugNovosti } from "@/lib/novosti";
import { apsolutniUrl, metaStranice } from "@/lib/seo";
import { BASE_URL } from "@/lib/siteUrl";
import { kazaloNovosti, novostZaAdresu, podaciClanka } from "@/lib/stranicaNovosti";

interface Props {
  params: Promise<{ slug: string }>;
}

// Statičan članak; izmjenu u CMS-u donosi webhook (`/api/revalidate`). Mora ostati literal.
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await kazaloNovosti()).map((n) => ({ slug: slugNovosti(n) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const n = await novostZaAdresu(slug);

  if (!n || odlukaSlugaNovosti(slug, n).vrsta !== "prikazi") return {};

  const title = naslovVijesti(n.title);
  const description = n.excerpt || htmlToMetaDescription(n.content) || "";

  return metaStranice({
    naslov: title,
    opis: description,
    putanja: putanjaNovosti(n),
    vrsta: "article",
    openGraph: { publishedTime: n.date, modifiedTime: n.updatedAt || n.date, section: "Novosti" },
  });
}

export default async function NovostPage({ params }: Props) {
  const { slug } = await params;
  const n = await novostZaAdresu(slug);
  const odluka = odlukaSlugaNovosti(slug, n);

  if (odluka.vrsta === "preusmjeri") permanentRedirect(odluka.putanja);

  if (odluka.vrsta === "nema" || !n) notFound();

  return <Clanak n={n} podaci={await podaciClanka(n)} logo={apsolutniUrl(BASE_URL, "/grb-336.webp")} />;
}
