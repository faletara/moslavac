import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { ImageResponse } from "next/og";
import { OG_CONTENT_TYPE, OG_SIZE, renderClubCrestCard } from "@/lib/app-shell/seo/clubCrestCard";
import { fetchHnsImageBytes, removeEdgeWhiteBackground } from "@/lib/hns/images";
import type { Team } from "@/types/hns";

/**
 * Zajednički okvir OG kartica: tokeni iz `globals.css` razriješeni u hex
 * (ImageResponse ne vidi CSS varijable), pisma s diska, grbovi i pločice
 * semafora s početne. Svaka kartica (utakmica, natjecanje, kategorija,
 * novost, igrač) je `kartica(<Okvir>…</Okvir>)`.
 */

export { OG_CONTENT_TYPE, OG_SIZE };

export const BOJE = {
  papir: "#F4F3EE",
  tinta: "#0B1230",
  kralj: "#1F3790",
  plava2: "#142668",
  plava3: "#0B1846",
  zlato: "#F6CE1F",
  naPlavoj: "rgba(244, 243, 238, .76)",
  crta: "rgba(244, 243, 238, .16)",
} as const;

/** `--dubina` s heroja; satori ne zna veličinu elipse u postocima, pa je oblik `ellipse at`. */
const DUBINA = "radial-gradient(ellipse at 68% 0%, #2B4AAE 0%, #1F3790 28%, #142668 60%, #0B1846 100%)";

export const MONO = "JetBrains Mono";

const PISMA = "src/lib/og/pisma";

/** Pisma su u repozitoriju: kartica ne ovisi o Google Fonts ni o mreži. */
async function pisma() {
  const [grotesk, mono] = await Promise.all([
    readFile(join(process.cwd(), PISMA, "SpaceGrotesk-Bold.ttf")),
    readFile(join(process.cwd(), PISMA, "JetBrainsMono-Medium.ttf")),
  ]);

  return [
    { name: "Space Grotesk", data: grotesk, weight: 700 as const, style: "normal" as const },
    { name: MONO, data: mono, weight: 500 as const, style: "normal" as const },
  ];
}

export async function kartica(sadrzaj: ReactElement): Promise<ImageResponse> {
  return new ImageResponse(sadrzaj, { ...OG_SIZE, fonts: await pisma() });
}

/**
 * OG slika sajta: grb kluba na noćnoj plavoj (logotip iz CMS-a, inače grb iz
 * `public/`). Ujedno pričuva kad HNS ili CMS ne odgovore.
 */
export function slikaSajta(): Promise<ImageResponse> {
  return renderClubCrestCard({ background: DUBINA, crestFile: "grb-hd.png", crestSize: 400 });
}

/**
 * Kartica iz podataka, a kad dohvat pukne ili podataka nema, slika sajta.
 *
 * ImageResponse sam postavi `max-age=0, must-revalidate`, a Next tada ne doda
 * `s-maxage` iz `revalidate` rute, pa CDN ne bi držao karticu. Bez tog
 * zaglavlja CDN je drži dan, kao i stranicu (ADR 0003).
 */
export async function iliSlikaSajta(crtaj: () => Promise<ImageResponse | null>): Promise<ImageResponse> {
  let slika: ImageResponse;

  try {
    slika = (await crtaj()) ?? (await slikaSajta());
  } catch {
    slika = await slikaSajta();
  }

  slika.headers.delete("Cache-Control");

  return slika;
}

/**
 * Kartica s fotografijom kao JPEG: PNG s naslovnom slikom ima i 1,5 MB, a
 * WhatsApp veće slike ne prikaže u pregledu. Zaglavlja (keš) ostaju.
 */
export async function uJpeg(odgovor: Response): Promise<Response> {
  const sharp = (await import("sharp")).default;
  const jpeg = await sharp(Buffer.from(await odgovor.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const zaglavlja = new Headers(odgovor.headers);

  zaglavlja.set("Content-Type", "image/jpeg");
  zaglavlja.delete("Content-Length");
  // Kao u `iliSlikaSajta`: bez zaglavlja ImageResponsea Next doda `s-maxage` iz `revalidate`.
  zaglavlja.delete("Cache-Control");

  return new Response(new Uint8Array(jpeg), { status: odgovor.status, headers: zaglavlja });
}

function dataUri(bytes: Buffer, tip: string): string {
  return `data:${tip};base64,${bytes.toString("base64")}`;
}

/** Naš grb iz `public/` (PNG: satori ne čita WebP). */
export async function nasGrb(): Promise<string | null> {
  try {
    return dataUri(await readFile(join(process.cwd(), "public/grb-hd.png")), "image/png");
  } catch {
    return null;
  }
}

/**
 * Grb tima ravno iz HNS-a (`fetchHnsImageBytes`, bez kruga kroz vlastitu
 * `/api/images` rutu): bijela podloga maknuta i smanjen na 256 px. Bez grba
 * kartica ostaje čitljiva, pa greška vraća `null`, ali se zapiše.
 */
export async function grbTima(team: Team | null, ourTeamId: number): Promise<string | null> {
  if (team?.id === ourTeamId) return nasGrb();

  if (!team?.picture) return null;

  try {
    const bytes = await fetchHnsImageBytes(team.picture);

    if (!bytes) {
      console.error(`OG: grb ${team.picture} (${team.name}) nije dohvaćen iz HNS-a`);

      return null;
    }

    const sharp = (await import("sharp")).default;
    const png = await sharp(await removeEdgeWhiteBackground(bytes))
      .resize({ width: 256, withoutEnlargement: true })
      .png()
      .toBuffer();

    return dataUri(png, "image/png");
  } catch (e) {
    console.error(`OG: grb ${team.picture} (${team.name}) nije obrađen`, e);

    return null;
  }
}

/**
 * Naslovna slika novosti kao JPEG izrezan na 1200×630: CMS može poslati WebP
 * (satori ga ne čita) i fotografiju od nekoliko MB.
 */
export async function naslovnaSlika(url: string | null): Promise<string | null> {
  if (!url) return null;

  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });

    if (!res.ok) return null;

    const sharp = (await import("sharp")).default;

    const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover" })
      .jpeg({ quality: 78 })
      .toBuffer();

    return dataUri(jpeg, "image/jpeg");
  } catch {
    return null;
  }
}

export function Grb({ src, velicina }: { src: string | null; velicina: number }) {
  if (!src) return <div style={{ display: "flex", width: velicina, height: velicina }} />;

  // eslint-disable-next-line @next/next/no-img-element -- satori crta samo <img>
  return <img src={src} width={velicina} height={velicina} alt="" style={{ objectFit: "contain" }} />;
}

/**
 * Pločica semafora (`.plocica`): gornja i donja polovica u dvije plave, tamni
 * rez po sredini i zarezi sa strane. `mi` je naša znamenka u zlatu.
 */
export function Plocica({ znak, visina, mi = false, sat = false }: { znak: string; visina: number; mi?: boolean; sat?: boolean }) {
  const sirina = Math.round(visina * (sat ? 0.9 : 0.74));

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: sirina,
        height: visina,
        borderRadius: Math.round(visina * 0.045),
        backgroundImage: `linear-gradient(to bottom, #102056 0%, #102056 50%, ${BOJE.plava3} 50%, ${BOJE.plava3} 100%)`,
        boxShadow: "0 30px 60px -30px rgba(0,0,0,.65)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: Math.round(visina * (sat ? 0.5 : 0.8)),
          lineHeight: 1,
          letterSpacing: sat ? "-0.02em" : 0,
          color: mi ? BOJE.zlato : BOJE.papir,
          marginTop: Math.round(visina * 0.02),
        }}
      >
        {znak}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: visina / 2 - 1, height: 2, background: "rgba(0,0,0,.55)" }} />
      <div style={{ position: "absolute", left: 0, top: visina / 2 - 7, width: 6, height: 14, background: BOJE.plava2 }} />
      <div style={{ position: "absolute", right: 0, top: visina / 2 - 7, width: 6, height: 14, background: BOJE.plava2 }} />
    </div>
  );
}

/** Dvotočka semafora (`.semafor__dv`): dva papirnata kvadratića. */
export function Dvotocka({ velicina }: { velicina: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: velicina * 2.2 }}>
      <div style={{ width: velicina, height: velicina, background: BOJE.papir, opacity: 0.9 }} />
      <div style={{ width: velicina, height: velicina, background: BOJE.papir, opacity: 0.9 }} />
    </div>
  );
}

/** Bijela oznaka kategorije (`.oznaka`): "SENIORI". */
export function Oznaka({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "7px 14px 6px",
        background: "#FFFFFF",
        color: BOJE.kralj,
        fontFamily: MONO,
        fontSize: 20,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

/** Stavke odvojene tankom crtom (`Meta`): "Treća NL Centar | 15. kolo". */
export function Meta({ stavke, velicina = 26, boja = BOJE.naPlavoj }: { stavke: string[]; velicina?: number; boja?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontSize: velicina, color: boja }}>
      {stavke.map((s, i) => (
        <div key={s} style={{ display: "flex", alignItems: "center" }}>
          {i > 0 && <div style={{ width: 1, height: velicina, background: BOJE.crta, margin: "0 16px" }} />}
          {s}
        </div>
      ))}
    </div>
  );
}

/** Zlatni natpis u kutiji (`.dvoboj__natpis`): "KRAJ", "UŽIVO 67'". */
export function Natpis({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "8px 16px 7px",
        background: BOJE.zlato,
        color: BOJE.tinta,
        fontFamily: MONO,
        fontSize: 22,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

/** Mono oznaka iznad podatka (`MJESTO`, `SLJEDEĆA`), kao na heroju natjecanja. */
export function Labela({ children, boja = BOJE.naPlavoj }: { children: ReactNode; boja?: string }) {
  return (
    <div style={{ display: "flex", fontFamily: MONO, fontSize: 20, letterSpacing: "0.16em", textTransform: "uppercase", color: boja }}>
      {children}
    </div>
  );
}

/**
 * Ploha kartice: noćna plava dubina s okomitim crtama heroja, zaglavlje s
 * grbom i imenom kluba, sadržaj ispod. `pozadina` zamijeni dubinu (naslovna
 * slika novosti).
 */
export function Okvir({
  grb,
  desno,
  pozadina,
  children,
}: {
  grb: string | null;
  /** Sadržaj desno u zaglavlju (natpis stanja, oznaka). */
  desno?: ReactNode;
  pozadina?: ReactNode;
  children: ReactNode;
}) {
  const ploha: CSSProperties = {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100%",
    backgroundColor: BOJE.plava3,
    color: BOJE.papir,
    fontFamily: "Space Grotesk",
  };

  // Satori ne zna `backgroundImage: "none"`, pa dubina ide samo bez slike.
  if (!pozadina) ploha.backgroundImage = DUBINA;

  return (
    <div style={ploha}>
      {pozadina}
      {!pozadina &&
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            style={{ position: "absolute", top: 0, bottom: 0, left: i * 120, width: 1, background: "rgba(244, 243, 238, .05)" }}
          />
        ))}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "40px 56px 0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Grb src={grb} velicina={60} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 30, lineHeight: 1, textTransform: "uppercase" }}>NK Vrapče</div>
            <div style={{ display: "flex", marginTop: 6, fontSize: 15, letterSpacing: "0.12em", color: BOJE.zlato }}>OD 1938.</div>
          </div>
        </div>
        {desno}
      </div>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", padding: "0 56px 44px" }}>{children}</div>
    </div>
  );
}
