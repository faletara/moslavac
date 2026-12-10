import "server-only";
import { cache } from "react";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { getHnsTeamId } from "@/lib/hns/client";
import { fetchMatchEvents, fetchMatchInfo } from "@/lib/hns/matches";
import {
  fetchLatestNews,
  fetchNewsById,
  fetchNewsBySlug,
  fetchNewsIndex,
  fetchNewsPaginated,
} from "@/lib/payload/getNews";
import type { MatchEvent } from "@/types/hns";
import type { News } from "@/types/news";
import { idIzAdreseNovosti, josNovosti, NOVOSTI_PO_STRANICI, utakmicaClanka, type UtakmicaClanka } from "./novosti";

/**
 * Jedna stranica liste, najnovije prvo. Pad CMS-a baca grešku umjesto prazne
 * liste, da se u keš ne upiše "nema novosti" nego ostane zadnja dobra stranica.
 */
export const stranicaNovosti = cache((broj: number) =>
  fetchNewsPaginated({ page: broj, size: NOVOSTI_PO_STRANICI, throwOnError: true }),
);

/** Sve novosti bez sadržaja: statični parametri i sitemap. */
export const kazaloNovosti = cache(() => fetchNewsIndex());

/**
 * Novost iz adrese: prvo po slugu iz CMS-a, pa po idu (stari linkovi
 * `/novosti/43` i slug iz naslova za novost bez sluga). Pad CMS-a baca
 * grešku, da se u keš ne upiše 404 za postojeću novost.
 */
export const novostZaAdresu = cache(async (slug: string): Promise<News | null> => {
  const poSlugu = await fetchNewsBySlug({ slug, throwOnError: true });

  if (poSlugu) return poSlugu;

  const id = idIzAdreseNovosti(slug);

  return id == null ? null : fetchNewsById({ id: String(id), throwOnError: true });
});

export interface PodaciClanka {
  utakmica: UtakmicaClanka | null;
  /** Događaji utakmice za strijelce u heroju; prazno bez utakmice. */
  dogadaji: MatchEvent[];
  jos: News[];
  ourTeamId: number;
}

/**
 * Utakmica uz članak dolazi s HNS-a samo kad novost nosi `sourceMatchId`.
 * Ako HNS zakaže, članak ostaje čitljiv bez kartice. Utakmica iz izvještaja
 * je odigrana i više se ne mijenja, pa smije u keš na dan.
 */
export async function podaciClanka(n: News): Promise<PodaciClanka> {
  const matchId = n.sourceMatchId;

  const [match, dogadaji, najnovije, teamId] = await Promise.all([
    matchId == null ? null : fetchMatchInfo({ matchId, revalidate: ONE_DAY_TTL }),
    matchId == null ? [] : fetchMatchEvents({ matchId, revalidate: ONE_DAY_TTL }),
    fetchLatestNews(),
    getHnsTeamId(),
  ]);

  return {
    utakmica: utakmicaClanka(n, match),
    dogadaji,
    jos: josNovosti(najnovije, n),
    ourTeamId: Number(teamId),
  };
}
