import type { ClanKadra, GrupaKadra, KategorijaKadra } from "@/lib/kadar";
import { putanjaKadra } from "@/lib/kadar";
import { R2_IZVOR } from "@/lib/cmsSlikaIzvor";
import { oznakaSezone } from "@/lib/sezona";
import type { PodaciKadra } from "@/lib/stranicaMomcadi";

/**
 * Zajednički model tri smjera prototipa stranice momčadi. Smjerovi dijele
 * podatke i razlikuju se samo u prikazu.
 */

export const SMJEROVI = ["a", "b", "c", "d"] as const;

export type Smjer = (typeof SMJEROVI)[number];

export const NAZIV_SMJERA: Record<Smjer, string> = {
  a: "Brugge zid",
  b: "Athletic urednički",
  c: "Album sličica",
  d: "Kao početna",
};

/** Kategorija bez igrača, za prikaz praznog stanja (`/proto/momcad/<smjer>/prazno`). */
export const PRAZNO = "prazno";

export function putanjaProto(smjer: Smjer, k: Pick<KategorijaKadra, "slug">): string {
  return putanjaKadra(k).replace(/^\/momcad/, `/proto/momcad/${smjer}`);
}

export interface Igrac extends ClanKadra {
  /** Naziv grupe ("Vratari", "Igrači"). */
  grupa: string;
}

export function igraciKadra(grupe: GrupaKadra[]): Igrac[] {
  return grupe.flatMap((g) => g.clanovi.map((c) => ({ ...c, grupa: g.naziv })));
}

export function inicijali(c: Pick<ClanKadra, "ime" | "prezime">): string {
  return `${c.ime.charAt(0)}${c.prezime.charAt(0)}`.toLocaleUpperCase("hr");
}

/** CMS fotka je obrađen portret s R2, HNS fotka je sirova kroz `/api/images`. */
export function izvorFotke(url: string | null): "cms" | "hns" | null {
  if (!url) return null;

  return url.startsWith(`${R2_IZVOR}/`) ? "cms" : "hns";
}

/** Liga po kojoj kartice broje: ona koju ima najviše igrača kategorije. */
export function najcescaLiga(clanovi: ClanKadra[]): string | null {
  const broj = new Map<string, number>();

  for (const c of clanovi) if (c.brojke?.liga) broj.set(c.brojke.liga, (broj.get(c.brojke.liga) ?? 0) + 1);

  return [...broj].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export type Brojka = "nastupi" | "golovi" | "minute";

export function vrijednost(c: ClanKadra, b: Brojka): number | null {
  if (!c.brojke?.liga) return null;

  return c.brojke[b];
}

/** Igrači s najvećom brojkom (više od nule), najviše `koliko`. */
export function lideri(igraci: Igrac[], b: Brojka, koliko = 3): { c: Igrac; v: number }[] {
  return igraci
    .flatMap((c) => {
      const v = vrijednost(c, b);

      return v != null && v > 0 ? [{ c, v }] : [];
    })
    .sort((x, y) => y.v - x.v || x.c.prezime.localeCompare(y.c.prezime, "hr"))
    .slice(0, koliko);
}

export function najvise(igraci: Igrac[], b: Brojka): number {
  return Math.max(0, ...igraci.map((c) => vrijednost(c, b) ?? 0));
}

/** "7" → "07", kao broj na Brugge kartici. */
export function dvoznamenkasto(n: number): string {
  return String(n).padStart(2, "0");
}

export function oznakaSezoneKadra(p: PodaciKadra): string | null {
  return p.sezona != null ? oznakaSezone(p.sezona) : null;
}

export const IGRAC = { one: "igrač", few: "igrača", many: "igrača" };

/** Veličine fotki po smjeru i stupcu mreže (`next/image` `sizes`). */
export const SIZES = {
  a: "(min-width: 1280px) 330px, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 50vw",
  bVelika: "(min-width: 1024px) 420px, (min-width: 640px) 60vw, 100vw",
  bMala: "(min-width: 1280px) 200px, (min-width: 1024px) 16vw, (min-width: 640px) 24vw, 33vw",
  c: "(min-width: 1280px) 260px, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw",
} as const;
