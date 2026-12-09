import passthrough from "@/lib/app-shell/shell/imageLoader";

interface ImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

/**
 * Kao zajednički passthrough, ali grbovi poštuju širinu iz `next/image`
 * srcseta: HNS grbovi kroz `/api/images` traže je od rute (HNS ih šalje u
 * punoj veličini, do ~450 kB, a stranice ih prikazuju na 28–104 px), a naš
 * grb od 336 px zamijeni se onim od 128 px kad je dovoljan.
 */
export default function imageLoader(params: ImageLoaderParams): string {
  const { src, width } = params;

  // Naš grb postoji u 128 i 336 px; manji je dovoljan kad srcset traži do 128 px.
  if (src === "/grb-336.webp" && width <= 128) return "/grb-128.webp";

  if (!src.startsWith("/api/images/")) return passthrough(params);

  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
