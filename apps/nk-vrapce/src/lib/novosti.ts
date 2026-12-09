import { slugify } from "@/lib/helpers/slug";
import type { Match } from "@/types/hns";
import type { BreadcrumbListJsonLd, ListItemJsonLd, NewsArticleJsonLd, OrganizationJsonLd } from "@/types/jsonld";
import type { News } from "@/types/news";
import { putanjaUtakmice, type OdlukaSluga } from "./utakmica";

/**
 * Model stranica novosti: čiste odluke iz domain tipova, bez dohvaćanja.
 * Stranice ih samo ispisuju.
 */

type ZaSlug = Pick<News, "id" | "slug" | "title">;

/** Slug iz CMS-a; novost bez njega dobiva slug iz naslova s idom na kraju. */
export function slugNovosti(n: ZaSlug): string {
  if (n.slug) return n.slug;

  return [slugify(n.title) || "novost", n.id].join("-");
}

export function putanjaNovosti(n: ZaSlug): string {
  return `/novosti/${slugNovosti(n)}`;
}

/**
 * Id novosti iz adrese kad je slug u CMS-u ne nađe: goli broj (stari linkovi
 * s početne, `/novosti/43`) ili broj na kraju sluga iz naslova.
 */
export function idIzAdreseNovosti(slug: string): number | null {
  const zadnji = slug.split("-").at(-1) ?? "";

  if (!/^\d+$/.test(zadnji)) return null;

  const id = Number(zadnji);

  return id > 0 ? id : null;
}

/** Što ruta radi s adresom kad zna novost: prikaz, 308 na kanonski slug ili 404. */
export function odlukaSlugaNovosti(slug: string, n: ZaSlug | null): OdlukaSluga {
  if (!n) return { vrsta: "nema" };

  return slug === slugNovosti(n) ? { vrsta: "prikazi" } : { vrsta: "preusmjeri", putanja: putanjaNovosti(n) };
}

/** Novosti po stranici: istaknuta preko dva stupca i 14 kartica pune četiri reda od četiri stupca. */
export const NOVOSTI_PO_STRANICI = 15;

/**
 * Prva stranica liste je `/novosti`, ostale `/novosti/stranica/<n>`. Broj je u
 * putanji, ne u `?page=`, pa je svaka stranica statična i može se indeksirati.
 */
export function putanjaStranice(broj: number): string {
  return broj === 1 ? "/novosti" : `/novosti/stranica/${broj}`;
}

export type OdlukaStranice =
  | { vrsta: "prikazi"; broj: number }
  | { vrsta: "preusmjeri"; putanja: string }
  | { vrsta: "nema" };

/** Samo kanonski broj (`2`, ne `02`) do zadnje stranice; `1` ide na `/novosti`, sve ostalo je 404. */
export function odlukaStranice(param: string, ukupnoStranica: number): OdlukaStranice {
  if (!/^[1-9]\d*$/.test(param)) return { vrsta: "nema" };

  const broj = Number(param);

  if (broj === 1) return { vrsta: "preusmjeri", putanja: putanjaStranice(1) };

  return broj <= ukupnoStranica ? { vrsta: "prikazi", broj } : { vrsta: "nema" };
}

export type StavkaPaginacije = number | "…";

/**
 * Brojevi u paginaciji: do sedam stranica sve, inače prva, zadnja i susjedi
 * trenutne. Rupa od jedne stranice pokaže tu stranicu umjesto "…".
 */
export function stavkePaginacije(trenutna: number, ukupno: number): StavkaPaginacije[] {
  if (ukupno <= 7) return Array.from({ length: ukupno }, (_, i) => i + 1);

  const vidljive = [...new Set([1, trenutna - 1, trenutna, trenutna + 1, ukupno])]
    .filter((n) => n >= 1 && n <= ukupno)
    .sort((a, b) => a - b);

  const stavke: StavkaPaginacije[] = [];

  let prosla = 0;

  for (const n of vidljive) {
    if (n - prosla === 2) stavke.push(prosla + 1);
    else if (prosla > 0 && n - prosla > 2) stavke.push("…");
    stavke.push(n);
    prosla = n;
  }

  return stavke;
}

/** "Još novosti" na kraju članka: najnovije, bez one koja se čita. */
export function josNovosti(sve: News[], trenutna: Pick<News, "id">, broj = 3): News[] {
  return sve.filter((n) => n.id !== trenutna.id).slice(0, broj);
}

export interface UtakmicaClanka {
  utakmica: Match;
  /** `null` kad HNS utakmici ne dopušta stranicu. */
  putanja: string | null;
}

/** Utakmica uz članak samo kad je novost o njoj (`sourceMatchId`) i HNS ju je vratio. */
export function utakmicaClanka(n: Pick<News, "sourceMatchId">, m: Match | null): UtakmicaClanka | null {
  if (n.sourceMatchId == null || !m || m.id !== n.sourceMatchId) return null;

  return { utakmica: m, putanja: m.allowDetail === false ? null : putanjaUtakmice(m) };
}

function bezKose(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

/**
 * `NewsArticle`. Novosti nemaju autora po imenu, pa je klub i autor i
 * izdavač. Slike su naslovna pa galerija, sve već apsolutne (R2).
 */
export function newsArticleJsonLd(
  n: News,
  { baseUrl, klub, logo }: { baseUrl: string; klub: string; logo: string | null },
): NewsArticleJsonLd {
  const base = bezKose(baseUrl);
  const url = `${base}${putanjaNovosti(n)}`;
  const izdavac: OrganizationJsonLd = { "@type": "SportsOrganization", name: klub, url: base };

  if (logo) izdavac.logo = { "@type": "ImageObject", url: logo };

  const jsonLd: NewsArticleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: n.title,
    datePublished: n.date,
    dateModified: n.updatedAt || n.date,
    author: izdavac,
    publisher: izdavac,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
  };

  const slike = [n.thumbnailPath, ...n.imagePaths].filter((s): s is string => Boolean(s));

  if (n.excerpt) jsonLd.description = n.excerpt;

  if (slike.length > 0) jsonLd.image = slike;

  return jsonLd;
}

function mrvice(baseUrl: string, zadnja: { name: string; putanja: string } | null): BreadcrumbListJsonLd {
  const base = bezKose(baseUrl);

  const stavke: ListItemJsonLd[] = [
    { "@type": "ListItem", position: 1, name: "Početna", item: `${base}/` },
    { "@type": "ListItem", position: 2, name: "Novosti", item: `${base}/novosti` },
  ];

  if (zadnja) stavke.push({ "@type": "ListItem", position: 3, name: zadnja.name, item: `${base}${zadnja.putanja}` });

  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: stavke };
}

/** Mrvice članka: Početna, Novosti, članak. */
export function breadcrumbNovosti(n: News, baseUrl: string): BreadcrumbListJsonLd {
  return mrvice(baseUrl, { name: n.title, putanja: putanjaNovosti(n) });
}

/** Mrvice stranice liste; prva stranica je sama lista. */
export function breadcrumbListe(broj: number, baseUrl: string): BreadcrumbListJsonLd {
  return mrvice(baseUrl, broj > 1 ? { name: `Stranica ${broj}`, putanja: putanjaStranice(broj) } : null);
}
