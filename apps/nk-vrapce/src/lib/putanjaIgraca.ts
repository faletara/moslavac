import { slugify } from "@/lib/helpers/slug";
import { odlukaSluga, type OdlukaSluga } from "./kanonski";

/**
 * Slug i putanja profila igrača, odvojeni od modela profila da ih klijentske
 * komponente (postave i tijek uživo) uvoze bez ostatka modela.
 */

export interface OsobaIgraca {
  personId: number;
  /** Puno ime kako ga piše HNS (ili CMS kad igrač nije nastupio). */
  ime: string;
}

/** `andrej-saronja-210819`: ime bez dijakritika, HNS `personId` na kraju. */
export function slugIgraca(igrac: OsobaIgraca): string {
  return [slugify(igrac.ime) || "igrac", igrac.personId].join("-");
}

export function putanjaIgraca(igrac: OsobaIgraca): string {
  return `/igraci/${slugIgraca(igrac)}`;
}

/** Što ruta radi sa slugom kad zna igrača iz njegovog `personId`: prikaz, 308 na kanonski ili 404. */
export function odlukaSlugaIgraca(slug: string, igrac: OsobaIgraca | null): OdlukaSluga {
  return odlukaSluga(slug, igrac, putanjaIgraca);
}

