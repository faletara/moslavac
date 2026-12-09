import "server-only";
import { cache } from "react";
import { slugify } from "@/lib/helpers/slug";
import { fetchAllCompetitions } from "@/lib/hns/competitions";
import { fetchPlayerAppearancesResult } from "@/lib/hns/players";
import type { RosterEntry } from "@/types/roster";
import { competitionLabel } from "./format";
import { profilIgraca, type OsobaIgraca, type ProfilIgraca } from "./igrac";
import { putanjaKadra } from "./kadar";
import { aktivnaSezonaKluba } from "./stranicaNatjecanja";
import { kadarKategorije, kategorijeSezone, osobaHns, PAGE_TTL, rosterKluba, zapisiIgraca } from "./stranicaMomcadi";

/** Igrač po `personId`: ime iz HNS-a, a za igrača koji nije nastupio iz CMS-a. */
export const igrac = cache(async (personId: number): Promise<(OsobaIgraca & { cms: RosterEntry | null }) | null> => {
  const [osoba, roster] = await Promise.all([osobaHns(personId), rosterKluba()]);
  const cms = roster.find((r) => r.personId === personId && r.position !== "trener") ?? null;
  const ime = osoba?.ime || cms?.displayName.trim();

  return ime ? { personId, ime, cms } : null;
});

export interface PodaciIgraca {
  profil: ProfilIgraca;
  fotka: string | null;
  /** Broj iz CMS-a, inače stalan broj s dresa (kao na kartici u kadru). */
  broj: number | null;
  /** "Vratar", "Obrana"…: iz CMS-a, a HNS zna samo vratara. */
  pozicija: string | null;
  kapetan: boolean;
  /** Kadar kategorije prvog natjecanja, za breadcrumbs i povratak. */
  kadar: { naziv: string; putanja: string };
}

/**
 * Profil igrača. Neuspio HNS dohvat baca grešku, da ISR zadrži zadnju dobru
 * stranicu umjesto da spremi prazan profil.
 */
export const podaciIgraca = cache(async (o: OsobaIgraca & { cms: RosterEntry | null }): Promise<PodaciIgraca | null> => {
  const [zapisi, nastupi, natjecanja, sezona, osoba] = await Promise.all([
    zapisiIgraca(o.personId),
    fetchPlayerAppearancesResult({ personId: o.personId, revalidate: PAGE_TTL }),
    fetchAllCompetitions({ revalidate: PAGE_TTL }),
    aktivnaSezonaKluba(),
    osobaHns(o.personId),
  ]);

  if (!zapisi.ok || !nastupi.ok) throw new Error(`HNS: profil igrača ${o.personId} nije dohvaćen`);

  const profil = profilIgraca({ zapisi: zapisi.records, nastupi: nastupi.appearances, natjecanja, aktivnaSezona: sezona });

  if (profil.blokovi.length === 0 && profil.prethodne.length === 0 && !o.cms) return null;

  const prvi = profil.blokovi[0] ?? null;
  const naziv = prvi ? competitionLabel(prvi.natjecanje.name).category : "Seniori";
  const kategorija = (await kategorijeSezone()).find((k) => k.naziv === naziv) ?? null;
  // broj i pozicija s kartice u kadru, da profil i kadar uvijek kažu isto
  const clan = kategorija
    ? (await kadarKategorije(kategorija)).grupe.flatMap((g) => g.clanovi).find((c) => c.personId === o.personId)
    : null;

  return {
    profil,
    fotka: osoba?.fotka || o.cms?.photo?.heroUrl || o.cms?.photo?.cardUrl || null,
    broj: clan?.broj ?? o.cms?.jerseyNumber ?? null,
    pozicija: clan?.pozicija ?? null,
    kapetan: clan?.kapetan ?? o.cms?.captain ?? false,
    kadar: { naziv, putanja: putanjaKadra({ slug: slugify(naziv) }) },
  };
});
