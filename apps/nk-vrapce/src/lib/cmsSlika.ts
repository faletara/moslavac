import "server-only";
import { R2_IZVOR } from "./cmsSlikaIzvor";

/**
 * CMS sprema originale na R2 (180–470 kB JPG), a kartice novosti i naslovna
 * članka prikazuju ih na 100–800 px. Ruta `/api/slike/<širina>/<datoteka>`
 * vrati original smanjen na širinu iz `next/image` srcseta, kao WebP.
 */

/** Širine iz `next.config.ts` (`imageSizes` + `deviceSizes`): CDN ne kešira proizvoljne piksele. */
const SIRINE = new Set([64, 128, 256, 640, 750, 828, 1080, 1920]);

const DATOTEKA = /^[^/\\]+\.(?:jpe?g|png|webp|avif)$/iu;

export function izvorCmsSlike(w: string, datoteka: string): { url: string; sirina: number } | null {
  const sirina = Number(w);

  if (!SIRINE.has(sirina)) return null;

  if (!DATOTEKA.test(datoteka) || datoteka.startsWith(".")) return null;

  return { url: `${R2_IZVOR}/${encodeURIComponent(datoteka)}`, sirina };
}

export async function smanjiCmsSliku(bajtovi: Buffer, sirina: number): Promise<Buffer> {
  const sharp = (await import("sharp")).default;

  return sharp(bajtovi)
    .rotate()
    .resize({ width: sirina, withoutEnlargement: true })
    .webp({ quality: 64, effort: 5 })
    .toBuffer();
}
