/** Poveznice zaglavlja. Početna je jedina stranica, pa su sve sidra na njoj. */
export interface NavLink {
  href: string;
  label: string;
}

export const GLAVNA_NAVIGACIJA: NavLink[] = [
  { href: "#utakmice", label: "Utakmice" },
  { href: "#skola", label: "Škola nogometa" },
  { href: "#novosti", label: "Novosti" },
  { href: "#navijaci", label: "Navijači" },
  { href: "#povijest", label: "Klub" },
];

export const DESNA_NAVIGACIJA: NavLink[] = [
  { href: "#shop", label: "Shop" },
  { href: "#kontakt", label: "Kontakt" },
];
