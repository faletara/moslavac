import type { Metadata } from "next";
import type { BreadcrumbListJsonLd, ListItemJsonLd } from "@/types/jsonld";
import { putanjaKadra, type KategorijaKadra } from "./kadar";
import { BASE_URL } from "./siteUrl";

/** Seniori bez utakmica u aktivnoj sezoni i dalje imaju `/momcad` (CMS roster). */
export const SENIORI: KategorijaKadra = { naziv: "Seniori", slug: "seniori", natjecanja: [] };

export function metaKadra(k: KategorijaKadra): Metadata {
  const title = `Momčad: ${k.naziv.toLocaleLowerCase("hr")}`;
  const description = `${k.naziv} NK Vrapče: igrači s nastupima, golovima i minutama, profil svakog igrača te zadnja i sljedeća utakmica.`;

  return {
    title,
    description,
    alternates: { canonical: putanjaKadra(k) },
    openGraph: { type: "website", title: `${title} | NK Vrapče`, description },
    twitter: { card: "summary_large_image", title: `${title} | NK Vrapče`, description },
  };
}

/** Početna › Momčad (seniori) › kategorija. */
export function breadcrumbKadra(k: KategorijaKadra): BreadcrumbListJsonLd {
  const base = BASE_URL.replace(/\/+$/, "");
  const stavke: ListItemJsonLd[] = [
    { "@type": "ListItem", position: 1, name: "Početna", item: `${base}/` },
    { "@type": "ListItem", position: 2, name: "Momčad", item: `${base}/momcad` },
  ];

  if (k.slug !== "seniori") stavke.push({ "@type": "ListItem", position: 3, name: k.naziv, item: `${base}${putanjaKadra(k)}` });

  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: stavke };
}
