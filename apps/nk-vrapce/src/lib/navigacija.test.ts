import { describe, expect, it } from "vitest";
import { KLUB } from "./club";
import { jeTrenutna, navigacija } from "./navigacija";

const TABLICA = "/natjecanja/treca-nl-centar-114608014";

describe("navigacija", () => {
  it("prvo prave stranice s Tablicom seniorske lige, pa sekcije početne i trgovina", () => {
    expect(navigacija({ tablica: TABLICA }).map((p) => [p.label, p.href, p.vrsta])).toEqual([
      ["Utakmice", "/utakmice", "stranica"],
      ["Tablica", TABLICA, "stranica"],
      ["Momčad", "/momcad", "stranica"],
      ["Novosti", "/novosti", "stranica"],
      ["Škola", "/#skola", "sidro"],
      ["Tribina", "/#tribina", "sidro"],
      ["Dođi na utakmicu", "/#dodi", "sidro"],
      ["Shop", KLUB.shop, "vanjska"],
    ]);
  });

  it("bez seniorske lige u sezoni nema Tablice", () => {
    expect(navigacija({ tablica: null }).map((p) => p.label)).not.toContain("Tablica");
  });
});

describe("jeTrenutna", () => {
  it.each([
    ["/utakmice", "/utakmice"],
    ["/utakmice", "/utakmice/juniori"],
    ["/utakmice", "/utakmice/vrapce-tresnjevka-2026-11-28-114648775"],
    [TABLICA, TABLICA],
    ["/momcad", "/momcad/kadeti"],
    ["/momcad", "/igraci/luka-maric-717382"],
    ["/novosti", "/novosti/stranica/2"],
    ["/novosti", "/novosti/pobjeda-u-rakitju"],
  ])("%s je trenutna na %s", (href, putanja) => {
    expect(jeTrenutna(href, putanja)).toBe(true);
  });

  it("poveznica nije trenutna na drugoj stranici ni na stranici sa sličnim početkom", () => {
    expect(jeTrenutna("/novosti", "/utakmice")).toBe(false);
    expect(jeTrenutna("/utakmice", "/utakmicex")).toBe(false);
  });

  it("Tablica je trenutna samo na seniorskoj ligi, ne na drugim natjecanjima", () => {
    expect(jeTrenutna(TABLICA, "/natjecanja/prva-nl-centar-juniori-114975565")).toBe(false);
  });

  it("sidro sekcije i trgovina nisu trenutni po putanji, ni na početnoj", () => {
    expect(jeTrenutna("/#skola", "/")).toBe(false);
    expect(jeTrenutna("/#skola", "/novosti")).toBe(false);
    expect(jeTrenutna(KLUB.shop, "/")).toBe(false);
  });

  it("početna je trenutna samo na sebi", () => {
    expect(jeTrenutna("/", "/")).toBe(true);
    expect(jeTrenutna("/", "/novosti")).toBe(false);
  });
});
