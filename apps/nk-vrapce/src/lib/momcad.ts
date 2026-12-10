import { getCometImageUrl } from "@/lib/hns/imageUrl";
import { putanjaIgraca } from "./putanjaIgraca";
import type { RosterEntry, RosterPosition } from "@/types/roster";

export interface Igrac {
  id: number;
  broj: number | null;
  /** Ime (ili imena) iznad prezimena. */
  ime: string;
  prezime: string;
  /** Oznaka na kartici samo za vratare ("Vratar"); ostali igrači je nemaju. */
  pozicija: string | null;
  kapetan: boolean;
  /** Obrađena fotka iz CMS-a, inače sirova iz HNS-a (Comet UUID kroz `/api/images`); bez nje `null`. */
  fotka: string | null;
  /** Profil igrača; igrač bez HNS `personId` (samo u CMS-u) ga nema. */
  putanja: string | null;
}

/** Red linije za slaganje (vratari prvi); oznaku na kartici nosi samo vratar. */
const POZICIJE: Record<Exclude<RosterPosition, "trener">, { naziv: string | null; red: number }> = {
  vratar: { naziv: "Vratar", red: 0 },
  obrambeni: { naziv: null, red: 1 },
  vezni: { naziv: null, red: 2 },
  napadac: { naziv: null, red: 3 },
};

function veliko(rijec: string): boolean {
  return rijec.length > 1 && rijec === rijec.toLocaleUpperCase("hr") && /\p{L}/u.test(rijec);
}

function lijepo(rijec: string): string {
  return rijec.charAt(0) + rijec.slice(1).toLocaleLowerCase("hr");
}

/**
 * "Marin Tomšić" je ime + prezime (zadnja riječ). CMS ponekad prezime upiše
 * verzalom ispred imena ("MARIĆ Luka"); tada je prezime riječ u verzalu.
 */
export function razdvojiIme(puno: string): { ime: string; prezime: string } {
  const rijeci = puno.trim().split(/\s+/);
  const uVerzalu = rijeci.findIndex(veliko);

  if (uVerzalu >= 0 && rijeci.length > 1) {
    return {
      ime: rijeci.filter((_, i) => i !== uVerzalu).join(" "),
      prezime: lijepo(rijeci[uVerzalu]),
    };
  }

  return { ime: rijeci.slice(0, -1).join(" "), prezime: rijeci.at(-1) ?? "" };
}

/**
 * Igrači seniorske momčadi po liniji (vratari prvi), unutar linije po broju.
 * `hnsFotke` je `personId` → Comet UUID iz `fetchPlayerPhotos`. CMS fotka ima
 * prednost: u CMS-u su obrađeni HNS portreti (izrezani, poravnati, prozirna
 * pozadina). Sirova HNS fotka je zamjena za igrača kojem fotka još nije obrađena.
 */
export function igraci(roster: RosterEntry[], hnsFotke: Record<number, string> = {}): Igrac[] {
  return roster
    .flatMap((r) => {
      if (r.position === "trener") return [];

      return [{ r, poz: POZICIJE[r.position] }];
    })
    .sort(
      (a, b) =>
        a.poz.red - b.poz.red ||
        (a.r.jerseyNumber ?? 99) - (b.r.jerseyNumber ?? 99) ||
        a.r.displayName.localeCompare(b.r.displayName, "hr"),
    )
    .map(({ r, poz }) => {
      const ime = razdvojiIme(r.displayName);

      return {
        id: r.id,
        broj: r.jerseyNumber,
        ...ime,
        pozicija: poz.naziv,
        kapetan: r.captain,
        fotka: r.photo?.cardUrl || (hnsFotke[r.personId] ? getCometImageUrl(hnsFotke[r.personId]) : null) || null,
        // HNS piše ime pa prezime; CMS zna prezime staviti prvo, a krivi slug bi značio 308.
        putanja: r.personId > 0 ? putanjaIgraca({ personId: r.personId, ime: `${ime.ime} ${ime.prezime}` }) : null,
      };
    });
}
