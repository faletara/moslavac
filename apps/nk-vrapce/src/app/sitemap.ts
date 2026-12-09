import type { MetadataRoute } from "next";
import { buildSitemap, type SitemapSource } from "@/lib/app-shell/seo/sitemap";
import { putanjaKadra } from "@/lib/kadar";
import { indeksirati, putanjaNatjecanja } from "@/lib/natjecanje";
import { BASE_URL } from "@/lib/siteUrl";
import { kategorijeSezone, profiliSezone } from "@/lib/stranicaMomcadi";
import { aktivnaSezonaKluba, natjecanjaSezone } from "@/lib/stranicaNatjecanja";
import { utakmiceSezone } from "@/lib/stranicaUtakmice";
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

/** Natjecanja aktivne sezone u kojima Vrapče igra, svih kategorija i kupova. */
const natjecanja: SitemapSource = async () => {
  const [sva, aktivna] = await Promise.all([natjecanjaSezone(), aktivnaSezonaKluba()]);

  return sva
    .filter((n) => indeksirati(n, aktivna))
    .map((n) => ({
      path: putanjaNatjecanja(n),
      changeFrequency: "weekly",
      priority: 0.7,
    }));
};

/** Kadar seniora (`/momcad`) i ostalih kategorija aktivne sezone. */
const kadrovi: SitemapSource = async () => {
  const putanje = new Set(["/momcad", ...(await kategorijeSezone()).map(putanjaKadra)]);

  return [...putanje].map((path) => ({ path, changeFrequency: "weekly", priority: 0.7 }));
};

/** Igrači koji su nastupili u aktivnoj sezoni; igrač samo iz CMS-a ima `noindex` profil. */
const igraci: SitemapSource = async () =>
  (await profiliSezone())
    .filter((p) => p.nastupio)
    .map((p) => ({ path: p.putanja, changeFrequency: "weekly", priority: 0.5 }));

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap({
    baseUrl: BASE_URL,
    routes: [{ path: "/", changeFrequency: "daily", priority: 1 }],
    sources: [utakmice, natjecanja, kadrovi, igraci],
  });
}
