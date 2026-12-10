import "server-only";
import { convertLexicalToHTML } from "@payloadcms/richtext-lexical/html";
import { z } from "zod";
import type { News, PaginatedNews } from "@/types/news";
import { fetchList, fetchOne, fetchPage } from "./fetchCollection";
import { mediaRef, tenantRef } from "./schemas";
import { resolveTenantSlug } from "./tenant";

export const newsSchema = z.object({
  id: z.number(),
  title: z.string().nullish().transform((text) => text ?? ""),
  slug: z.string().nullish().default(null),
  content: z.object({ root: z.unknown() }).nullish().default(null),
  publishedAt: z.string().nullish().transform((text) => text ?? ""),
  excerpt: z.string().nullish().default(null),
  thumbnail: mediaRef,
  gallery: z
    .array(z.object({ id: z.string().nullish(), image: mediaRef }))
    .nullish()
    .default(null),
  tenant: tenantRef,
  sourceMatchId: z.union([z.number(), z.string()]).nullish().default(null),
  createdAt: z.string().nullish().transform((text) => text ?? ""),
  updatedAt: z.string().nullish().transform((text) => text ?? ""),
});

type PayloadNews = z.output<typeof newsSchema>;

function tenantSlugOf(tenant: PayloadNews["tenant"]): string {
  return tenant?.slug ?? resolveTenantSlug();
}

type LexicalToHtml = typeof convertLexicalToHTML;

/**
 * `toHtml` postoji da test ne mora mockati modul: pretvarač je teški serverski
 * paket, a ovdje je dovoljan bilo koji poziv s istim potpisom.
 */
export function adaptNews(
  doc: PayloadNews,
  toHtml: LexicalToHtml = convertLexicalToHTML,
): News {
  const html = doc.content
    ? // SAFETY: Payload čuva Lexical stablo u `content.root`; tip stupca je
      // širi od onoga što pretvarač traži, a sadržaj je isti.
      toHtml({
        data: doc.content as Parameters<LexicalToHtml>[0]["data"],
      })
    : "";

  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt,
    content: html,
    date: doc.publishedAt ?? doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.publishedAt ?? doc.createdAt,
    thumbnailPath: doc.thumbnail?.url ?? null,
    imagePaths:
      doc.gallery?.flatMap((item) =>
        item.image === null ? [] : [item.image.url],
      ) ?? [],
    tenantId: tenantSlugOf(doc.tenant),
    // Payload numeric polje stiže kao string iz `numeric` stupca.
    sourceMatchId:
      doc.sourceMatchId == null ? null : Number(doc.sourceMatchId) || null,
  };
}

export const fetchLatestNews = (): Promise<News[]> =>
  fetchList<PayloadNews, News>({
    collection: "news",
    schema: newsSchema,
    sort: "-publishedAt",
    limit: 6,
    adapt: (doc) => adaptNews(doc),
  });

export const fetchNewsPaginated = (params: {
  page: number;
  size: number;
  throwOnError?: boolean;
}): Promise<PaginatedNews> =>
  fetchPage<PayloadNews, News>({
    collection: "news",
    schema: newsSchema,
    sort: "-publishedAt",
    page: params.page,
    size: params.size,
    throwOnError: params.throwOnError,
    adapt: (doc) => adaptNews(doc),
  });

export const fetchNewsBySlug = (params: {
  slug: string;
  throwOnError?: boolean;
}): Promise<News | null> =>
  fetchOne<PayloadNews, News>({
    collection: "news",
    schema: newsSchema,
    where: { "where[slug][equals]": params.slug },
    throwOnError: params.throwOnError,
    adapt: (doc) => adaptNews(doc),
  });

/** Najnovija novost o utakmici (`sourceMatchId`), ili `null` kad je nema. */
export const fetchNewsByMatchId = (params: {
  matchId: number;
}): Promise<News | null> =>
  fetchList<PayloadNews, News>({
    collection: "news",
    schema: newsSchema,
    where: { "where[sourceMatchId][equals]": params.matchId },
    sort: "-publishedAt",
    limit: 1,
    adapt: (doc) => adaptNews(doc),
  }).then((news) => news[0] ?? null);

export const fetchNewsById =(params: { id: string; throwOnError?: boolean }): Promise<News | null> =>
  fetchOne<PayloadNews, News>({
    collection: "news",
    schema: newsSchema,
    where: { "where[id][equals]": params.id },
    throwOnError: params.throwOnError,
    adapt: (doc) => adaptNews(doc),
  });

/** Kazalo svih novosti (id, slug, naslov, datumi) bez sadržaja: za statične
 * parametre i sitemap kluba koji novostima bez sluga gradi slug iz naslova. */
export interface NewsIndexEntry {
  id: number;
  slug: string | null;
  title: string;
  date: string;
  updatedAt: string;
}

export const fetchNewsIndex = (): Promise<NewsIndexEntry[]> =>
  fetchList<PayloadNews, NewsIndexEntry>({
    collection: "news",
    schema: newsSchema,
    sort: "-publishedAt",
    limit: 1000,
    depth: 0,
    adapt: (doc) => ({
      id: doc.id,
      slug: doc.slug,
      title: doc.title,
      date: doc.publishedAt || doc.createdAt,
      updatedAt: doc.updatedAt || doc.publishedAt || doc.createdAt,
    }),
  });

/** Slug + timestamps only, for the sitemap. `depth: 0` and no lexical→HTML
 * conversion keep it cheap even across the full news archive. */
export interface NewsSitemapEntry {
  slug: string;
  date: string;
  updatedAt: string;
}

export const fetchNewsSitemapEntries = (): Promise<NewsSitemapEntry[]> =>
  fetchList<PayloadNews, NewsSitemapEntry | null>({
    collection: "news",
    schema: newsSchema,
    sort: "-publishedAt",
    limit: 1000,
    depth: 0,
    adapt: (doc) =>
      doc.slug
        ? {
            slug: doc.slug,
            date: doc.publishedAt ?? doc.createdAt,
            updatedAt: doc.updatedAt ?? doc.publishedAt ?? doc.createdAt,
          }
        : null,
  }).then((entries) =>
    entries.filter((entry): entry is NewsSitemapEntry => entry !== null),
  );
