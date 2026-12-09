import { describe, expect, it } from "vitest";
import imageLoader from "./imageLoader";

describe("imageLoader", () => {
  it("asks the crest route for the srcset width", () => {
    expect(imageLoader({ src: "/api/images/abc?transparent=1", width: 256 })).toBe(
      "/api/images/abc?transparent=1&w=256",
    );
    expect(imageLoader({ src: "/api/images/abc", width: 96 })).toBe("/api/images/abc?w=96");
  });

  it("swaps our 336 px crest for the 128 px one when that width is enough", () => {
    expect(imageLoader({ src: "/grb-336.webp", width: 128 })).toBe("/grb-128.webp");
    expect(imageLoader({ src: "/grb-336.webp", width: 256 })).toBe("/grb-336.webp");
  });

  it("sends CMS photos from R2 through the resize route at the srcset width", () => {
    expect(
      imageLoader({ src: "https://pub-35bc4cccae554273b4931967f1b01ba9.r2.dev/2.jpg", width: 828 }),
    ).toBe("/api/slike/828/2.jpg");
    expect(
      imageLoader({
        src: "https://pub-35bc4cccae554273b4931967f1b01ba9.r2.dev/a%20b%20(1).jpg",
        width: 640,
      }),
    ).toBe("/api/slike/640/a%20b%20(1).jpg");
  });

  it("serves the stadium photo as the WebP of the srcset width", () => {
    expect(imageLoader({ src: "/stadion.jpg", width: 828 })).toBe("/stadion-828.webp");
    expect(imageLoader({ src: "/stadion.jpg", width: 1920 })).toBe("/stadion-1920.webp");
    expect(imageLoader({ src: "/stadion.jpg", width: 256 })).toBe("/stadion.jpg");
  });

  it("leaves local and remote images untouched", () => {
    expect(imageLoader({ src: "/grb-336.webp", width: 256 })).toBe("/grb-336.webp");
    expect(imageLoader({ src: "https://res.cloudinary.com/x.jpg", width: 640 })).toBe(
      "https://res.cloudinary.com/x.jpg",
    );
  });
});
