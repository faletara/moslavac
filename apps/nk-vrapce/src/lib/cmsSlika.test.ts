import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { izvorCmsSlike, smanjiCmsSliku } from "./cmsSlika";

const fotka = () =>
  sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#123456" } })
    .jpeg()
    .toBuffer();

describe("izvorCmsSlike", () => {
  it("maps a srcset width and file name to the R2 original", () => {
    expect(izvorCmsSlike("828", "2.jpg")).toEqual({
      url: "https://pub-35bc4cccae554273b4931967f1b01ba9.r2.dev/2.jpg",
      sirina: 828,
    });
    expect(izvorCmsSlike("640", "a b (1).jpg")?.url).toBe(
      "https://pub-35bc4cccae554273b4931967f1b01ba9.r2.dev/a%20b%20(1).jpg",
    );
  });

  it("refuses widths outside next/image sizes, so the CDN cache is not split per pixel", () => {
    expect(izvorCmsSlike("829", "2.jpg")).toBeNull();
    expect(izvorCmsSlike("", "2.jpg")).toBeNull();
  });

  it("refuses anything that is not a file in the bucket", () => {
    expect(izvorCmsSlike("640", "../x.jpg")).toBeNull();
    expect(izvorCmsSlike("640", "")).toBeNull();
    expect(izvorCmsSlike("640", "skripta.js")).toBeNull();
  });
});

describe("smanjiCmsSliku", () => {
  it("scales the original down to the width as WebP", async () => {
    const slika = await smanjiCmsSliku(await fotka(), 640);
    const meta = await sharp(slika).metadata();

    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(640);
    expect(meta.height).toBe(480);
  });

  it("never enlarges a small original", async () => {
    const mala = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#fff" } })
      .jpeg()
      .toBuffer();

    expect((await sharp(await smanjiCmsSliku(mala, 1080)).metadata()).width).toBe(300);
  });
});
