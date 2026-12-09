import "server-only";
import { cache } from "react";
import { slugify } from "@/lib/helpers/slug";
import { fetchAllCompetitions } from "@/lib/hns/competitions";
import { fetchPlayerAppearancesResult } from "@/lib/hns/players";
import type { RosterEntry } from "@/types/roster";
import { competitionLabel } from "./format";
import { imaProfil, profilIgraca, type OsobaIgraca, type ProfilIgraca } from "./igrac";
import { putanjaKadra } from "./kadar";
import { idNatjecanjaSezone } from "./stranicaNatjecanja";
import { kadarKategorije, kategorijeSezone, osobaHns, PAGE_TTL, rosterKluba, zapisiIgraca } from "./stranicaMomcadi";

/** Igrač po `personId`: ime iz HNS-a, a za igrača koji nije nastupio iz CMS-a. */
export const igrac = cache(async (personId: number): Promise<(OsobaIgraca & { cms: RosterEntry | null }) | null> => {
  const [osoba, roster] = await Promise.all([osobaHns(personId), rosterKluba()]);
  const cms = roster.find((r) => r.personId === personId && r.position !== "trener") ?? null;
  const ime = osoba?.ime || cms?.displayName.trim();

  return ime ? { personId, ime, cms } : null;
});

/**
 * Od zadanih igrača oni koji imaju stranicu profila (`imaProfil`), za
 * poveznice iz postava, tijeka, strijelaca i kartona. Igrač čija se
 * statistika ne dohvati nema poveznicu, osim ako je u CMS-ovom kadru.
 */
export async function profiliIgraca(personIds: (number | null | undefined)[]): Promise<number[]> {
  const ids = [...new Set(personIds.filter((id): id is number => id != null && id > 0))];

  if (ids.length === 0) return [];

  const [roster, natjecanjaSezone] = await Promise.all([rosterKluba(), idNatjecanjaSezone()]);
  const cms = new Set(roster.filter((r) => r.position !== "trener").map((r) => r.personId));
  const imaju = await Promise.all(
    ids.map(async (personId) => {
      if (cms.has(personId)) return true;

      const zapisi = await zapisiIgraca(personId);

      return zapisi.ok && imaProfil({ zapisi: zapisi.records, natjecanjaSezone, cms: false });
    }),
  );

  return ids.filter((_, i) => imaju[i]);
}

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
 * Profil igrača, samo aktivna sezona; `null` kad igrač nema profil
 * (`imaProfil`). Neuspio HNS dohvat baca grešku, da ISR zadrži zadnju dobru
 * stranicu umjesto da spremi prazan profil.
 */
export const podaciIgraca = cache(async (o: OsobaIgraca & { cms: RosterEntry | null }): Promise<PodaciIgraca | null> => {
  const [zapisi, nastupi, natjecanja, sezona, osoba] = await Promise.all([
    zapisiIgraca(o.personId),
    fetchPlayerAppearancesResult({ personId: o.personId, revalidate: PAGE_TTL }),
    fetchAllCompetitions({ revalidate: PAGE_TTL }),
    idNatjecanjaSezone(),
    osobaHns(o.personId),
  ]);

  if (!zapisi.ok || !nastupi.ok) throw new Error(`HNS: profil igrača ${o.personId} nije dohvaćen`);

  if (!imaProfil({ zapisi: zapisi.records, natjecanjaSezone: sezona, cms: o.cms != null })) return null;

  const profil = profilIgraca({ zapisi: zapisi.records, nastupi: nastupi.appearances, natjecanja, natjecanjaSezone: sezona });

  const prvi = profil.blokovi[0] ?? null;
  const naziv = prvi ? competitionLabel(prvi.natjecanje.name).uzrast : "Seniori";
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
