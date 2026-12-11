import { Anton, Caveat_Brush, JetBrains_Mono, Space_Grotesk, Urbanist } from "next/font/google";
import "./globals.css";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Pokret from "@/components/pokret/Pokret";
import { PRIJE_CRTANJA } from "@/components/pokret/prijeCrtanja";
import PredUcitaj from "@/components/sdk/PredUcitaj";
import ClubRootShell from "@/lib/app-shell/shell/ClubRootShell";
import { clubMetadataRoute } from "@/lib/app-shell/shell/clubRoutes";
import { navigacijaKluba } from "@/lib/navigacijaKluba";
import { BASE_URL } from "@/lib/siteUrl";

/*
 * Pisma se ne predučitavaju (`preload: false`): osam <link rel=preload> (~180 kB)
 * dijelilo je mrežu s onim što heroj treba i Lighthouse ih je brojao u LCP.
 * `display: swap` crta odmah zamjenskim pismom s prilagođenim metrikama, pa
 * izgled ostaje isti. Mjerenje: .scratch/nk-vrapce-utakmice/performance.md.
 */

/** Naslovi, golema slova i brojke na semaforu. */
const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

/** Heroj (VRAPČE i semafor) ostaje u Space Grotesku. */
const spaceGrotesk = Space_Grotesk({
  variable: "--font-heroj",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

/** Sve osim heroja: mekani geometrijski sans, s kurzivom za istaknutu riječ. */
const urbanist = Urbanist({
  variable: "--font-tekst",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

/** Rukom pisane bilješke ("5 bodova do vrha!"). */
const caveat = Caveat_Brush({
  variable: "--font-caveat",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  weight: "500",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

export const generateMetadata = clubMetadataRoute(BASE_URL);

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const poveznice = await navigacijaKluba();

  return (
    <ClubRootShell
      fontVariables={`${anton.variable} ${spaceGrotesk.variable} ${urbanist.variable} ${caveat.variable} ${jetbrains.variable}`}
      baseUrl={BASE_URL}
      bodyClassName=""
    >
      <script dangerouslySetInnerHTML={{ __html: PRIJE_CRTANJA }} />
      <a className="preskoci" href="#sadrzaj">
        Preskoči na sadržaj
      </a>
      <Header poveznice={poveznice} />
      <main id="sadrzaj">{children}</main>
      <Footer poveznice={poveznice} />
      <PredUcitaj />
      <Pokret />
    </ClubRootShell>
  );
}
