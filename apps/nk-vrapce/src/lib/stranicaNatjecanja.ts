import "server-only";
import { cache } from "react";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { getHnsTeamId } from "@/lib/hns/client";
import { fetchAllCompetitionMatches, fetchAllCompetitions, fetchCompetitionInfo } from "@/lib/hns/competitions";
import {
  fetchCompetitionGoalStats,
  fetchCompetitionRedCardStats,
  fetchCompetitionYellowCardStats,
  fetchTeamStandings,
} from "@/lib/hns/standings";
import type { Competition, CompetitionPlayerStat, Match } from "@/types/hns";
import {
  kartoniIgraca,
  nasPolozaj,
  poKolima,
  prethodnoNatjecanje,
  prikazTablice,
  type KartoniIgraca,
  type NasPolozaj,
  type PrikazTablice,
} from "./natjecanje";
import { ligeKategorije } from "./raspored";
import { aktivnaSezona } from "./sezona";
import { utakmiceSezone } from "./stranicaUtakmice";

/**
 * Rok keša HNS poziva stranice natjecanja, isti kao njezin `revalidate`. Next
 * uzima najkraći rok na stranici, pa bi zadani TTL fetchera (180 s) vratio
 * renderiranje svakih nekoliko minuta (ADR 0003).
 */
const PAGE_TTL = ONE_DAY_TTL;

type SId = Competition & { id: number };

/** Natjecanja aktivne sezone u kojima Vrapče ima utakmicu, svih kategorija i kupova. */
export const natjecanjaSezone = cache(async (): Promise<SId[]> => {
  const [utakmice, sva] = await Promise.all([utakmiceSezone(), fetchAllCompetitions({ revalidate: PAGE_TTL })]);
  const poId = new Map<number, SId>();

  for (const m of utakmice) {
    const id = m.competition?.id;

    if (id == null || poId.has(id)) continue;

    const izPopisa = sva.find((c) => c.id === id);

    poId.set(id, { ...(izPopisa ?? m.competition!), id });
  }

  return [...poId.values()];
});

/** Idovi natjecanja aktivne sezone: stranica natjecanja, indeks utakmica i profili igrača uparuju se po idu. */
export const idNatjecanjaSezone = cache(async (): Promise<ReadonlySet<number>> => new Set((await natjecanjaSezone()).map((n) => n.id)));

/** Početna godina aktivne sezone, iz naših utakmica (nova postaje aktivna prvom objavljenom utakmicom). */
export const aktivnaSezonaKluba = cache(async (): Promise<number | null> => aktivnaSezona(await utakmiceSezone()));

/** Natjecanje po HNS idu: iz popisa momčadi, a za nepoznato iz HNS-a. */
export const natjecanje = cache(async (id: number): Promise<SId | null> => {
  const sva = await fetchAllCompetitions({ revalidate: PAGE_TTL });
  const c = sva.find((n) => n.id === id) ?? (await fetchCompetitionInfo({ competitionId: id, revalidate: PAGE_TTL }));

  return c ? { ...c, id } : null;
});

export interface PodaciNatjecanja {
  ourTeamId: number;
  tablica: PrikazTablice;
  /** Naše utakmice u natjecanju, po kolima. */
  utakmice: Match[];
  strijelci: CompetitionPlayerStat[];
  kartoni: KartoniIgraca[];
}

export async function podaciNatjecanja(n: SId): Promise<PodaciNatjecanja> {
  const imaTablicu = n.showStandings !== false;
  const [teamId, utakmice, tablica, golovi, zuti, crveni] = await Promise.all([
    getHnsTeamId(),
    fetchAllCompetitionMatches({ competitionId: n.id, revalidate: PAGE_TTL }),
    imaTablicu ? fetchTeamStandings({ competitionId: n.id, revalidate: PAGE_TTL }) : Promise.resolve([]),
    fetchCompetitionGoalStats({ competitionId: n.id, revalidate: PAGE_TTL }),
    fetchCompetitionYellowCardStats({ competitionId: n.id, revalidate: PAGE_TTL }),
    fetchCompetitionRedCardStats({ competitionId: n.id, revalidate: PAGE_TTL }),
  ]);
  const nase = poKolima(utakmice);
  let prikaz = prikazTablice({ natjecanje: n, tablica, utakmice: nase, prethodno: null });

  // Nova sezona bez odigranog kola: tablica prošle sezone iste lige.
  if (prikaz.vrsta === "prazno") {
    const prethodno = prethodnoNatjecanje(await fetchAllCompetitions({ revalidate: PAGE_TTL }), n);

    if (prethodno) {
      const staraTablica = await fetchTeamStandings({ competitionId: prethodno.id, revalidate: PAGE_TTL });

      prikaz = prikazTablice({ natjecanje: n, tablica, utakmice: nase, prethodno: { natjecanje: prethodno, tablica: staraTablica } });
    }
  }

  return {
    ourTeamId: Number(teamId),
    tablica: prikaz,
    utakmice: nase,
    strijelci: golovi.filter((s) => s.value > 0).sort((a, b) => b.value - a.value),
    kartoni: kartoniIgraca(zuti, crveni),
  };
}

/**
 * Naše mjesto u svakoj ligi kategorije, za blok "Na tablici" na stranici
 * kategorije. Prazno za kategoriju bez lige s tablicom ili dok nova sezona
 * nema odigrano kolo.
 */
export async function naTabliciKategorije(
  kategorija: string,
): Promise<{ natjecanje: SId; polozaj: NasPolozaj }[]> {
  const sezona = await utakmiceSezone();
  const lige = ligeKategorije(sezona, kategorija);
  const teamId = Number(await getHnsTeamId());
  const redovi = await Promise.all(
    lige.map(async (liga) => {
      const tablica = await fetchTeamStandings({ competitionId: liga.id, revalidate: PAGE_TTL });
      const prikaz = prikazTablice({
        natjecanje: liga,
        tablica,
        utakmice: poKolima(sezona.filter((m) => m.competition?.id === liga.id)),
        prethodno: null,
      });
      const polozaj = nasPolozaj(prikaz, teamId);

      return polozaj ? [{ natjecanje: liga, polozaj }] : [];
    }),
  );

  return redovi.flat();
}
