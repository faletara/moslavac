import type { Metadata } from "next";
import type { BreadcrumbListJsonLd } from "@/types/jsonld";

/**
 * Zajedničko svakoj stranici za tražilice: apsolutni URL, mrvice i
 * metapodaci (naslov, opis, kanonski URL, OG i Twitter blok).
 */

const KLUB = "NK Vrapče";

/** OG slika sajta iz `app/opengraph-image.tsx`, za stranice bez vlastite kartice. */
const SLIKA_SAJTA = { url: "/opengraph-image", width: 1200, height: 630 };

/** `https://nk-vrapce.hr` + `/utakmice`, bez dvostruke kose crte. */
export function apsolutniUrl(baseUrl: string, putanja: string): string {
  return `${baseUrl.replace(/\/+$/, "")}${putanja}`;
}

export interface Mrvica {
  naziv: string;
  putanja: string;
}

/** BreadcrumbList koji uvijek počinje Početnom. */
export function mrvice(baseUrl: string, stavke: Mrvica[]): BreadcrumbListJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ naziv: "Početna", putanja: "/" }, ...stavke].map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: s.naziv,
      item: apsolutniUrl(baseUrl, s.putanja),
    })),
  };
}

/**
 * Metapodaci stranice. `<title>` dobiva "| NK Vrapče" iz predloška layouta, a
 * OG i Twitter naslov ga nose izravno. Stranica bez vlastite `opengraph-image`
 * rute traži `slikaSajta`: kad stranica postavi `openGraph`, Next ne nasljeđuje
 * sliku s početne.
 */
export function metaStranice(p: {
  naslov: string;
  opis: string;
  putanja: string;
  vrsta?: "website" | "article" | "profile";
  /** `false`: `noindex, follow`. */
  indeksirati?: boolean;
  slikaSajta?: boolean;
  openGraph?: Record<string, string | undefined>;
}): Metadata {
  const naslov = `${p.naslov} | ${KLUB}`;
  const slike = p.slikaSajta ? { images: [SLIKA_SAJTA] } : {};

  return {
    title: p.naslov,
    description: p.opis || undefined,
    ...(p.indeksirati === false ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: p.putanja },
    openGraph: { type: p.vrsta ?? "website", title: naslov, description: p.opis || undefined, url: p.putanja, ...slike, ...p.openGraph },
    twitter: { card: "summary_large_image", title: naslov, description: p.opis || undefined, ...slike },
  };
}
