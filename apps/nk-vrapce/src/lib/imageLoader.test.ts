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

  it("leaves local and remote images untouched", () => {
    expect(imageLoader({ src: "/grb-336.webp", width: 256 })).toBe("/grb-336.webp");
    expect(imageLoader({ src: "https://res.cloudinary.com/x.jpg", width: 640 })).toBe(
      "https://res.cloudinary.com/x.jpg",
    );
  });
});
