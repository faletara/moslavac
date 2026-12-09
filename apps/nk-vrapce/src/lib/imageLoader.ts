import passthrough from "@/lib/app-shell/shell/imageLoader";
import { R2_IZVOR, RUTA_CMS_SLIKA } from "./cmsSlikaIzvor";

const STADION = new Set([640, 750, 828, 1080, 1920]);

interface ImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

/**
 * Kao zajednički passthrough, ali slike poštuju širinu iz `next/image`
 * srcseta: HNS grbovi kroz `/api/images` traže je od rute (HNS ih šalje u
 * punoj veličini, do ~450 kB, a stranice ih prikazuju na 28–104 px), CMS
 * fotke s R2 idu kroz `/api/slike`, koja smanji original (do 470 kB), a naš
 * grb od 336 px zamijeni se onim od 128 px kad je dovoljan.
 */
export default function imageLoader(params: ImageLoaderParams): string {
  const { src, width } = params;

  // Naš grb postoji u 128 i 336 px; manji je dovoljan kad srcset traži do 128 px.
  if (src === "/grb-336.webp" && width <= 128) return "/grb-128.webp";

  // Fotka igrališta (1920 px JPG, 319 kB) postoji kao WebP u širinama iz `deviceSizes`.
  if (src === "/stadion.jpg" && STADION.has(width)) return `/stadion-${width}.webp`;

  if (src.startsWith(`${R2_IZVOR}/`)) return `${RUTA_CMS_SLIKA}/${width}/${src.slice(R2_IZVOR.length + 1)}`;

  if (!src.startsWith("/api/images/")) return passthrough(params);

  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
