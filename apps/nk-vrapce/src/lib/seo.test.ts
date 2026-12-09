import { describe, expect, it } from "vitest";
import { idIzSluga, odlukaSluga } from "./kanonski";
import { apsolutniUrl, metaStranice, mrvice } from "./seo";

describe("apsolutniUrl", () => {
  it("bez dvostruke kose crte, i kad baza završava kosom", () => {
    expect(apsolutniUrl("https://nk-vrapce.hr/", "/utakmice")).toBe("https://nk-vrapce.hr/utakmice");
    expect(apsolutniUrl("https://nk-vrapce.hr", "/")).toBe("https://nk-vrapce.hr/");
  });
});

describe("mrvice", () => {
  it("počinju Početnom, pozicije redom, apsolutni URL-ovi", () => {
    expect(mrvice("https://nk-vrapce.hr/", [{ naziv: "Utakmice", putanja: "/utakmice" }])).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Početna", item: "https://nk-vrapce.hr/" },
        { "@type": "ListItem", position: 2, name: "Utakmice", item: "https://nk-vrapce.hr/utakmice" },
      ],
    });
  });
});

describe("metaStranice", () => {
  it("naslov, opis, kanonski URL i OG/Twitter s imenom kluba", () => {
    const meta = metaStranice({ naslov: "Novosti", opis: "Opis", putanja: "/novosti" });

    expect(meta).toMatchObject({
      title: "Novosti",
      description: "Opis",
      alternates: { canonical: "/novosti" },
      openGraph: { type: "website", title: "Novosti | NK Vrapče", description: "Opis", url: "/novosti" },
      twitter: { card: "summary_large_image", title: "Novosti | NK Vrapče" },
    });
    expect(meta).not.toHaveProperty("robots");
    expect(meta.openGraph).not.toHaveProperty("images");
  });

  it("stranica bez vlastite kartice dobiva OG sliku sajta", () => {
    const meta = metaStranice({ naslov: "Momčad", opis: "Opis", putanja: "/momcad", slikaSajta: true });

    expect(meta.openGraph).toMatchObject({ images: [{ url: "/opengraph-image", width: 1200, height: 630 }] });
    expect(meta.twitter).toMatchObject({ images: [{ url: "/opengraph-image" }] });
  });

  it("izvan indeksa: noindex, follow", () => {
    expect(metaStranice({ naslov: "x", opis: "y", putanja: "/x", indeksirati: false }).robots).toEqual({
      index: false,
      follow: true,
    });
  });
});

describe("odlukaSluga (zajednička za sve rute)", () => {
  const putanja = (e: { id: number; ime: string }) => `/igraci/${e.ime}-${e.id}`;

  it("kanonski prikaz, drugi slug 308, bez entiteta 404", () => {
    const e = { id: 7, ime: "ana" };

    expect(odlukaSluga("ana-7", e, putanja)).toEqual({ vrsta: "prikazi" });
    expect(odlukaSluga("7", e, putanja)).toEqual({ vrsta: "preusmjeri", putanja: "/igraci/ana-7" });
    expect(odlukaSluga("ana-7", null, putanja)).toEqual({ vrsta: "nema" });
  });

  it("id iz zadnjeg dijela sluga", () => {
    expect(idIzSluga("vrapce-tresnjevka-2026-12-06-114648775")).toBe(114648775);
    expect(idIzSluga("juniori")).toBeNull();
    expect(idIzSluga("vrapce-0")).toBeNull();
  });
});
