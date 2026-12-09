import { KLUB } from "./club";
import type { Sekcija } from "./sekcije";

/**
 * Model navigacije: donja traka na mobitelu, sheet "Više", zaglavlje i
 * podnožje nude iste destinacije. Prave stranice imaju putanju; ono što
 * postoji samo kao sekcija početne vodi na sidro `/#…`, pa radi s bilo koje
 * stranice.
 */

/** Mjesto na donjoj traci; sve što nije na traci je pod "Više". */
export type Odrediste = "pocetna" | "utakmice" | "tablica" | "momcad" | "vise";

export interface Poveznica {
  href: string;
  label: string;
  /** Kratki opis ispod naziva u sheetu "Više". */
  opis?: string;
  /** Izvan stranice (trgovina): nova kartica. */
  vanjska?: boolean;
}

export interface PoveznicaTrake extends Poveznica {
  odrediste: Exclude<Odrediste, "vise">;
}

export interface Navigacija {
  traka: PoveznicaTrake[];
  vise: Poveznica[];
  /** Zaglavlje i podnožje: sve osim Početne, kojoj je poveznica grb. */
  sve: Poveznica[];
}

export function navigacija({
  tablica,
  sekcije,
}: {
  /** Putanja seniorske lige aktivne sezone, ili `null` kad je nema. */
  tablica: string | null;
  /** Sekcije početne koje ovise o podacima i trenutno se prikazuju. */
  sekcije: readonly Sekcija[];
}): Navigacija {
  const traka: PoveznicaTrake[] = [
    { odrediste: "pocetna", href: "/", label: "Početna" },
    { odrediste: "utakmice", href: "/utakmice", label: "Utakmice" },
    ...(tablica ? [{ odrediste: "tablica" as const, href: tablica, label: "Tablica" }] : []),
    { odrediste: "momcad", href: "/momcad", label: "Momčad" },
  ];

  const vise: Poveznica[] = [
    { href: "/novosti", label: "Novosti", opis: "Vijesti i izvještaji s utakmica" },
    { href: "/#skola", label: "Škola", opis: "Škola nogometa i uzrasti" },
    { href: "/#tribina", label: "Tribina", opis: "Lunatics od 1993." },
    { href: "/#dodi", label: "Kontakt", opis: `Dođi na utakmicu · ${KLUB.adresa}` },
    sekcije.includes("shop")
      ? { href: "/#shop", label: "Shop", opis: "Dresovi i klupski artikli" }
      : { href: KLUB.shop, label: "Shop", opis: "Klupski box na navijaj.com", vanjska: true },
  ];

  const stranice = traka.slice(1).map(({ href, label }) => ({ href, label }));

  return { traka, vise, sve: [...stranice, ...vise] };
}

function ispod(putanja: string, korijen: string): boolean {
  return putanja === korijen || putanja.startsWith(`${korijen}/`);
}

/** Destinacija trake označena na stranici; `null` za stranicu izvan navigacije. */
export function aktivnoOdrediste(putanja: string): Odrediste | null {
  if (putanja === "/") return "pocetna";

  if (ispod(putanja, "/utakmice")) return "utakmice";

  if (ispod(putanja, "/natjecanja")) return "tablica";

  if (ispod(putanja, "/momcad") || ispod(putanja, "/igraci")) return "momcad";

  if (ispod(putanja, "/novosti")) return "vise";

  return null;
}

/**
 * Je li poveznica stranica na kojoj posjetitelj jest (`aria-current="page"`).
 * Sidro sekcije nije stranica: na početnoj ga označava položaj skrola.
 */
export function jeTrenutna(href: string, putanja: string): boolean {
  if (href.includes("#") || href === "/" || !href.startsWith("/")) return href === putanja;

  if (href === "/momcad" && ispod(putanja, "/igraci")) return true;

  return ispod(putanja, href);
}
