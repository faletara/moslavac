import { Anton, Caveat_Brush, JetBrains_Mono, Space_Grotesk, Urbanist } from "next/font/google";
import "./globals.css";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Pokret from "@/components/pokret/Pokret";
import Uvod from "@/components/pokret/Uvod";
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

/**
 * Prije prvog crtanja, ako pokret nije smanjen, skripta ubaci u <head> stil
 * `#pokret-stil` koji drži elemente s `data-p` prozirnima dok ih Pokret ne
 * preuzme, a pri prvom otvaranju početne u sesiji i `#uvod-stil` koji pokaže
 * zavjesu. Zavjesa je samo na početnoj: na drugim stranicama prekrivala bi
 * sadržaj dok GSAP ne odigra uvod, pa je LCP čekao JS (ticket 16). Stil, ne klasa ni atribut na <html>: React pri hidrataciji
 * uspoređuje atribute <html>. Ako se Pokret ne javi za 6 s, stilovi se maknu
 * i stranica stoji mirno.
 */
const PRIJE_CRTANJA = `(function(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;function stil(id,css){var s=document.createElement("style");s.id=id;s.textContent=css;document.head.appendChild(s)}stil("pokret-stil","[data-p]{opacity:0}");try{if(location.pathname==="/"&&!sessionStorage.getItem("vrapce-uvod"))stil("uvod-stil",".zavjesa-uvod{position:fixed;inset:0;z-index:60;display:block;pointer-events:none}.zavjesa-uvod [data-uvod=grb]{opacity:0}.zavjesa-uvod [data-uvod=natpis]{transform:translateY(110%)}")}catch(e){}setTimeout(function(){if(!window.pokretSpreman)document.querySelectorAll("#pokret-stil,#uvod-stil").forEach(function(s){s.remove()})},6000)})()`;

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
      <Uvod />
      <a className="preskoci" href="#sadrzaj">
        Preskoči na sadržaj
      </a>
      <Header poveznice={poveznice} />
      <main id="sadrzaj">{children}</main>
      <Footer poveznice={poveznice} />
      <Pokret />
      <PredUcitaj />
    </ClubRootShell>
  );
}
