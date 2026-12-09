import type { NextConfig } from "next";
import { clubNextConfig } from "../../packages/config/src/next";

const zajednicki = clubNextConfig();

const config: NextConfig = {
  ...zajednicki,
  images: {
    ...zajednicki.images,
    // Grbovi se prikazuju na 28–104 px; bez manjih širina srcset počinje od
    // 256 px i mobitel vuče grb četiri puta veći od prikaza (ticket 16).
    imageSizes: [64, 128, 256],
    // Fotka preko cijelog mobitela (360–412 px × DPR 1,75–2) dobije 750 ili 828, ne 1080.
    deviceSizes: [640, 750, 828, 1080, 1920],
  },
  // OG kartice čitaju pisma i naš grb s diska (`src/lib/og/okvir.tsx`).
  outputFileTracingIncludes: {
    "/**/opengraph-image*": ["./src/lib/og/pisma/*.ttf", "./public/grb-hd.png"],
  },
};

export default config;
