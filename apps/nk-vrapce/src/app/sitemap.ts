import type { MetadataRoute } from "next";
import { buildSitemap, type SitemapSource } from "@/lib/app-shell/seo/sitemap";
import { BASE_URL } from "@/lib/siteUrl";
import { putanjaRasporeda } from "@/lib/raspored";
import { raspored, utakmiceSezone } from "@/lib/stranicaUtakmice";
import { putanjaUtakmice } from "@/lib/utakmica";

export const revalidate = 3600;

/** Sve utakmice aktivne sezone, svih kategorija, kojima HNS dopušta stranicu. */
const utakmice: SitemapSource = async () =>
  (await utakmiceSezone())
    .filter((m) => m.id != null && m.allowDetail !== false)
    .map((m) => ({
      path: putanjaUtakmice(m),
      lastModified: m.kickoffAtUtcMs,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

/** Stranica svake kategorije koja ima utakmice u aktivnoj sezoni. */
const kategorije: SitemapSource = async () =>
  (await raspored(null)).kategorije.map((k) => ({
    path: putanjaRasporeda(k),
    changeFrequency: "daily",
    priority: 0.8,
  }));

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap({
    baseUrl: BASE_URL,
    routes: [
      { path: "/", changeFrequency: "daily", priority: 1 },
      { path: "/utakmice", changeFrequency: "daily", priority: 0.9 },
    ],
    sources: [kategorije, utakmice],
  });
}
