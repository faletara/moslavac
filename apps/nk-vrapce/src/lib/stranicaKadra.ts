import type { Metadata } from "next";
import type { BreadcrumbListJsonLd, SportsTeamJsonLd } from "@/types/jsonld";
import { putanjaKadra, timJsonLd, type GrupaKadra, type KategorijaKadra } from "./kadar";
import { metaStranice, mrvice } from "./seo";
import { BASE_URL } from "./siteUrl";

/** Seniori bez utakmica u aktivnoj sezoni i dalje imaju `/momcad` (CMS roster). */
export const SENIORI: KategorijaKadra = { naziv: "Seniori", slug: "seniori", natjecanja: [] };

export function metaKadra(k: KategorijaKadra): Metadata {
  const title = `Momčad: ${k.naziv.toLocaleLowerCase("hr")}`;
  const description = `${k.naziv} NK Vrapče: igrači s nastupima, golovima i minutama, profil svakog igrača te zadnja i sljedeća utakmica.`;

  return metaStranice({ naslov: title, opis: description, putanja: putanjaKadra(k), slikaSajta: true });
}

/** JSON-LD stranice kadra: mrvice i `SportsTeam` kategorije. */
export function jsonLdKadra(k: KategorijaKadra, grupe: GrupaKadra[]): [BreadcrumbListJsonLd, SportsTeamJsonLd] {
  return [breadcrumbKadra(k), timJsonLd({ kategorija: k, grupe, baseUrl: BASE_URL, klub: "NK Vrapče" })];
}

/** Početna › Momčad (seniori) › kategorija. */
export function breadcrumbKadra(k: KategorijaKadra): BreadcrumbListJsonLd {
  return mrvice(BASE_URL, [
    { naziv: "Momčad", putanja: "/momcad" },
    ...(k.slug !== "seniori" ? [{ naziv: k.naziv, putanja: putanjaKadra(k) }] : []),
  ]);
}
