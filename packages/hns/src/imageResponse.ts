import "server-only";

import { fetchHnsImageBytes, removeEdgeWhiteBackground } from "./images";

export const runtime = "nodejs";

const CACHE_CONTROL =
  "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Widths a caller may ask for with `?w=`: Next's default `imageSizes` and
 * `deviceSizes`, so a club loader can pass `next/image` widths straight
 * through while the CDN cache is not split per arbitrary pixel value.
 */
const WIDTHS = new Set([
  16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840,
]);

function askedWidth(url: URL): number | null {
  const w = Number(url.searchParams.get("w"));

  return WIDTHS.has(w) ? w : null;
}

/**
 * HNS ships crests at full size (up to ~450 kB) while pages show them at
 * 28–104 px. A width scales the image down (never up) and re-encodes it as
 * WebP, which keeps transparency at about 40 % of the PNG's bytes.
 */
async function scaleDown(bytes: Buffer, width: number): Promise<Buffer> {
  const sharp = (await import("sharp")).default;

  return sharp(bytes)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90 })
    .toBuffer();
}

function detectContentType(bytes: Buffer): string {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return "image/jpeg";
  }

  return "application/octet-stream";
}

/**
 * What the route serves for an HNS image's bytes: `?transparent=1` knocks the
 * white square out (PNG), `?w=` scales down to WebP. Without either, the bytes
 * go out exactly as HNS sent them.
 */
export async function prepareHnsImage(
  bytes: Buffer,
  url: URL,
): Promise<{ bytes: Buffer; contentType: string }> {
  const width = askedWidth(url);

  if (url.searchParams.get("transparent") === "1") {
    const knockedOut = await removeEdgeWhiteBackground(bytes);

    return width
      ? { bytes: await scaleDown(knockedOut, width), contentType: "image/webp" }
      : { bytes: knockedOut, contentType: "image/png" };
  }

  if (width) return { bytes: await scaleDown(bytes, width), contentType: "image/webp" };

  return { bytes, contentType: detectContentType(bytes) };
}

export async function createHnsImageResponse(
  req: Request,
  uuid: string,
): Promise<Response> {
  if (!UUID_RE.test(uuid)) {
    return new Response("Invalid image id", { status: 400 });
  }

  const bytes = await fetchHnsImageBytes(uuid);

  if (!bytes) {
    return new Response("Image not found", { status: 404 });
  }

  const image = await prepareHnsImage(bytes, new URL(req.url));

  return new Response(new Uint8Array(image.bytes), {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": CACHE_CONTROL,
    },
  });
}
