import { describe, expect, it } from "vitest";
import { KLUB } from "./club";
import { aktivnoOdrediste, jeTrenutna, navigacija } from "./navigacija";

const TABLICA = "/natjecanja/treca-nl-centar-114608014";

describe("navigacija", () => {
  it("traka nosi Početnu, Utakmice, Tablicu seniorske lige i Momčad, ostalo je pod Više", () => {
    const nav = navigacija({ tablica: TABLICA, sekcije: ["shop"] });

    expect(nav.traka.map((p) => [p.odrediste, p.href])).toEqual([
      ["pocetna", "/"],
      ["utakmice", "/utakmice"],
      ["tablica", TABLICA],
      ["momcad", "/momcad"],
    ]);
    expect(nav.vise.map((p) => [p.label, p.href])).toEqual([
      ["Novosti", "/novosti"],
      ["Škola", "/#skola"],
      ["Tribina", "/#tribina"],
      ["Kontakt", "/#dodi"],
      ["Shop", "/#shop"],
    ]);
  });

  it("bez seniorske lige u sezoni nema Tablice", () => {
    const nav = navigacija({ tablica: null, sekcije: [] });

    expect(nav.traka.map((p) => p.odrediste)).toEqual(["pocetna", "utakmice", "momcad"]);
  });

  it("kad početna nema sekciju shopa, Shop vodi na trgovinu", () => {
    const shop = navigacija({ tablica: TABLICA, sekcije: [] }).vise.find((p) => p.label === "Shop");

    expect(shop).toMatchObject({ href: KLUB.shop, vanjska: true });
  });

  it("zaglavlje i podnožje nude sve destinacije osim Početne, kojoj je poveznica grb", () => {
    const nav = navigacija({ tablica: TABLICA, sekcije: ["shop"] });

    expect(nav.sve.map((p) => p.label)).toEqual([
      "Utakmice",
      "Tablica",
      "Momčad",
      "Novosti",
      "Škola",
      "Tribina",
      "Kontakt",
      "Shop",
    ]);
  });
});

describe("aktivnoOdrediste", () => {
  it.each([
    ["/", "pocetna"],
    ["/utakmice", "utakmice"],
    ["/utakmice/juniori", "utakmice"],
    ["/utakmice/vrapce-tresnjevka-114648690", "utakmice"],
    [TABLICA, "tablica"],
    ["/natjecanja/prva-nl-centar-juniori-114975565", "tablica"],
    ["/momcad", "momcad"],
    ["/momcad/kadeti", "momcad"],
    ["/igraci/luka-maric-717382", "momcad"],
    ["/novosti", "vise"],
    ["/novosti/stranica/2", "vise"],
    ["/novosti/pobjeda-u-rakitju", "vise"],
  ])("%s je %s", (putanja, odrediste) => {
    expect(aktivnoOdrediste(putanja)).toBe(odrediste);
  });

  it("stranica izvan navigacije nema aktivnu destinaciju", () => {
    expect(aktivnoOdrediste("/nepostojeca")).toBeNull();
    expect(aktivnoOdrediste("/utakmicex")).toBeNull();
  });
});

describe("jeTrenutna", () => {
  it("poveznica na stranicu je trenutna na njoj i na stranicama ispod nje", () => {
    expect(jeTrenutna("/novosti", "/novosti/pobjeda-u-rakitju")).toBe(true);
    expect(jeTrenutna("/utakmice", "/utakmice/juniori")).toBe(true);
    expect(jeTrenutna("/momcad", "/igraci/luka-maric-717382")).toBe(true);
    expect(jeTrenutna(TABLICA, TABLICA)).toBe(true);
    expect(jeTrenutna("/novosti", "/utakmice")).toBe(false);
  });

  it("Tablica je trenutna samo na seniorskoj ligi, ne na drugim natjecanjima", () => {
    expect(jeTrenutna(TABLICA, "/natjecanja/prva-nl-centar-juniori-114975565")).toBe(false);
  });

  it("sidro sekcije početne nije trenutno po putanji, ni na početnoj", () => {
    expect(jeTrenutna("/#skola", "/")).toBe(false);
    expect(jeTrenutna("/#skola", "/novosti")).toBe(false);
  });
});
