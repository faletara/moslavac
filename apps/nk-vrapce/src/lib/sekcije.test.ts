import { describe, expect, it } from "vitest";
import { sekcije } from "./sekcije";

const prazno = { sezona: null, raspored: null, igraci: [], news: [], shop: null };

describe("sekcije", () => {
  it("bez podataka početna nema nijednu sekciju koja ovisi o podacima", () => {
    expect([...sekcije(prazno)]).toEqual([]);
  });

  it("sezona se prikazuje od prvog odigranog kola ili s tablicom", () => {
    expect(sekcije({ ...prazno, sezona: { stats: { played: 0 }, tablica: [] } }).has("sezona")).toBe(false);
    expect(sekcije({ ...prazno, sezona: { stats: { played: 1 }, tablica: [] } }).has("sezona")).toBe(true);
    expect(sekcije({ ...prazno, sezona: { stats: { played: 0 }, tablica: [{}] } }).has("sezona")).toBe(true);
  });

  it("ostale sekcije postoje kad imaju sadržaj", () => {
    const sve = sekcije({
      sezona: { stats: { played: 3 }, tablica: [{}] },
      raspored: { vrsta: "raspored", utakmice: [] },
      igraci: [{}],
      news: [{}],
      shop: { products: [], total: 0, categoryUrl: "https://navijaj.com" },
    });

    expect([...sve].sort()).toEqual(["momcad", "novosti", "raspored", "sezona", "shop"]);
  });
});
