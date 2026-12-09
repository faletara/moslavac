import { izvorCmsSlike, smanjiCmsSliku } from "@/lib/cmsSlika";

export const runtime = "nodejs";

/*
 * Statična ruta koja se generira pri prvom zahtjevu i ostaje u kešu: novi
 * upload na R2 dobije novo ime datoteke, pa se smanjena slika ne mijenja.
 * Bez keša svaki je zahtjev išao na R2 i kroz sharp (~300 ms).
 */
export const dynamic = "force-static";

export function generateStaticParams(): { sirina: string; datoteka: string }[] {
  return [];
}

const CACHE_CONTROL = "public, max-age=604800, s-maxage=31536000, stale-while-revalidate=86400";

export async function GET(_req: Request, ctx: RouteContext<"/api/slike/[sirina]/[datoteka]">) {
  const { sirina, datoteka } = await ctx.params;
  const izvor = izvorCmsSlike(sirina, decodeURIComponent(datoteka));

  if (!izvor) return new Response("Slika ne postoji", { status: 404 });

  const odgovor = await fetch(izvor.url);

  // Greška se baca, ne vraća: vraćeni odgovor bi ostao u kešu.
  if (!odgovor.ok) throw new Error(`R2 ${odgovor.status}: ${izvor.url}`);

  const slika = await smanjiCmsSliku(Buffer.from(await odgovor.arrayBuffer()), izvor.sirina);

  return new Response(new Uint8Array(slika), {
    headers: { "Content-Type": "image/webp", "Cache-Control": CACHE_CONTROL },
  });
}
