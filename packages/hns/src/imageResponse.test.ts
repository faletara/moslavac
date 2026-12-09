import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { prepareHnsImage } from "./imageResponse";

/** A 400×400 crest: red disc on an opaque white square, like many HNS crests. */
const crest = () =>
  sharp({
    create: { width: 400, height: 400, channels: 4, background: "#ffffff" },
  })
    .composite([
      {
        input: Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><circle cx="200" cy="200" r="150" fill="#c00"/></svg>',
        ),
      },
    ])
    .png()
    .toBuffer();

const serve = async (query = "") =>
  prepareHnsImage(await crest(), new URL(`http://localhost/api/images/x${query}`));

const widthOf = async (query: string) => (await sharp((await serve(query)).bytes).metadata()).width;

describe("prepareHnsImage", () => {
  it("serves the original bytes when nothing is asked for", async () => {
    const image = await serve();

    expect(image.contentType).toBe("image/png");
    expect(image.bytes.equals(await crest())).toBe(true);
  });

  it("scales a transparent crest down to the asked width as a WebP that keeps alpha", async () => {
    const image = await serve("?transparent=1&w=96");
    const meta = await sharp(image.bytes).metadata();

    expect(image.contentType).toBe("image/webp");
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(96);
    expect(meta.hasAlpha).toBe(true);
  });

  it("scales an opaque crest down too", async () => {
    expect(await widthOf("?w=128")).toBe(128);
  });

  it("never enlarges past the source", async () => {
    expect(await widthOf("?w=640")).toBe(400);
  });

  it("ignores a width that is not one of the image sizes, so the cache cannot be split per pixel", async () => {
    expect(await widthOf("?transparent=1&w=97")).toBe(400);
  });
});
