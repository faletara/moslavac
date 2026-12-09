import { KLUB } from "./club";

/**
 * Model navigacije: zaglavlje, mobilni izbornik i podnožje nude iste
 * destinacije. Prave stranice imaju putanju; ono što postoji samo kao sekcija
 * početne vodi na sidro `/#…`, pa radi s bilo koje stranice.
 */

export interface Poveznica {
  href: string;
  label: string;
  /** Kraći naziv za zaglavlje na desktopu, gdje je mjesta malo. */
  kratko?: string;
  /** Stranica stranice, sekcija početne ili trgovina izvan stranice (nova kartica). */
  vrsta: "stranica" | "sidro" | "vanjska";
}

export function navigacija({
  tablica,
}: {
  /** Putanja seniorske lige aktivne sezone, ili `null` kad je nema. */
  tablica: string | null;
}): Poveznica[] {
  return [
    { href: "/utakmice", label: "Utakmice", vrsta: "stranica" },
    ...(tablica ? [{ href: tablica, label: "Tablica", vrsta: "stranica" as const }] : []),
    { href: "/momcad", label: "Momčad", vrsta: "stranica" },
    { href: "/novosti", label: "Novosti", vrsta: "stranica" },
    { href: "/#skola", label: "Škola", vrsta: "sidro" },
    { href: "/#tribina", label: "Tribina", vrsta: "sidro" },
    { href: "/#dodi", label: "Dođi na utakmicu", kratko: "Kontakt", vrsta: "sidro" },
    { href: KLUB.shop, label: "Shop", vrsta: "vanjska" },
  ];
}

function ispod(putanja: string, korijen: string): boolean {
  return putanja === korijen || putanja.startsWith(`${korijen}/`);
}

/**
 * Je li poveznica stranica na kojoj posjetitelj jest (`aria-current="page"`).
 * Profil igrača pripada Momčadi. Sidro sekcije nije stranica: na početnoj ga
 * označava položaj skrola.
 */
export function jeTrenutna(href: string, putanja: string): boolean {
  if (href.includes("#") || href === "/" || !href.startsWith("/")) return href === putanja;

  if (href === "/momcad" && ispod(putanja, "/igraci")) return true;

  return ispod(putanja, href);
}
