import type { Sekcija } from "@/lib/home";

/** Poveznice zaglavlja. Početna je jedina stranica, pa su sve sidra na njoj. */
export interface NavLink {
  href: string;
  label: string;
}

/** Sidro sekcije koja postoji samo s podacima nosi `sekcija`; ostale su uvijek na stranici. */
interface Stavka extends NavLink {
  sekcija?: Sekcija;
}

const GLAVNA: Stavka[] = [
  { href: "#novosti", label: "Novosti", sekcija: "novosti" },
  { href: "#sezona", label: "Sezona", sekcija: "sezona" },
  { href: "#raspored", label: "Utakmice", sekcija: "raspored" },
  { href: "#shop", label: "Shop", sekcija: "shop" },
  { href: "#momcad", label: "Momčad", sekcija: "momcad" },
  { href: "#tribina", label: "Tribina" },
  { href: "#skola", label: "Škola" },
];

const SVE: Stavka[] = [
  { href: "#novosti", label: "Novosti", sekcija: "novosti" },
  { href: "#sezona", label: "Sezona", sekcija: "sezona" },
  { href: "#raspored", label: "Utakmice", sekcija: "raspored" },
  { href: "#shop", label: "Shop", sekcija: "shop" },
  { href: "#momcad", label: "Momčad", sekcija: "momcad" },
  { href: "#tribina", label: "Tribina" },
  { href: "#skola", label: "Škola" },
  { href: "#dodi", label: "Dođi na utakmicu" },
];

function samoPrikazane(stavke: Stavka[], sekcije: readonly Sekcija[]): NavLink[] {
  return stavke
    .filter((s) => !s.sekcija || sekcije.includes(s.sekcija))
    .map(({ href, label }) => ({ href, label }));
}

/** Navigacija u zaglavlju (desktop). */
export function glavnaNavigacija(sekcije: readonly Sekcija[]): NavLink[] {
  return samoPrikazane(GLAVNA, sekcije);
}

/** Mobilni izbornik i podnožje. */
export function izbornik(sekcije: readonly Sekcija[]): NavLink[] {
  return samoPrikazane(SVE, sekcije);
}

/**
 * Sidra vode na sekcije početne. Izvan početne (utakmice, natjecanja) sidro
 * bez putanje ne postoji na stranici, pa poveznica nosi i putanju početne.
 */
export function hrefSidra(href: string, naPocetnoj: boolean): string {
  return naPocetnoj || !href.startsWith("#") ? href : `/${href}`;
}
