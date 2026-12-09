import { describe, expect, it } from "vitest";
import type { Competition, Match, TeamRanking } from "@/types/hns";
import {
  aktivnaSezona,
  natjecanjaSezone,
  kandidatiSezona, odaberiSezonu, oznakaSezone, polozaj, sezonaIzNaziva, sezonaZaDatum } from "./sezona";

function natjecanje(id: number, name: string): Competition {
  return { id, name } as Competition;
}

const LIGA_2526 = natjecanje(1, "Treća NL Centar 25/26");
const LIGA_2627 = natjecanje(2, "Treća NL Centar 26/27");
const KUP_2627 = natjecanje(3, "KUP ZNS-a - SENIORI 26/27");
const KADETI_2627 = natjecanje(4, "PRVA NL CENTAR KADETI 26./27.");

describe("sezonaIzNaziva i oznakaSezone", () => {
  it("čita oba HNS zapisa sezone", () => {
    expect(sezonaIzNaziva("Treća NL Centar 26/27")).toBe(2026);
    expect(sezonaIzNaziva("PRVA NL CENTAR JUNIORI 26./27.")).toBe(2026);
    expect(sezonaIzNaziva("1. liga skupina A")).toBeNull();
    // statistika igrača piše sezonu punim godinama
    expect(sezonaIzNaziva("PRVA NL CENTAR JUNIORI 2026./2027.")).toBe(2026);
    expect(sezonaIzNaziva("TREĆA NL CENTAR 2025/2026")).toBe(2025);
    expect(sezonaIzNaziva("2.\"B2\" ZNL LIMAČI 26/27 - 2017")).toBe(2026);
    expect(oznakaSezone(2026)).toBe("Sezona 2026./27.");
    expect(oznakaSezone(2099)).toBe("Sezona 2099./00.");
  });
});

describe("sezonaZaDatum", () => {
  it("sezona počinje u kolovozu po zagrebačkom vremenu", () => {
    expect(sezonaZaDatum(Date.UTC(2026, 11, 7))).toBe(2026);
    expect(sezonaZaDatum(Date.UTC(2027, 6, 15))).toBe(2026);
    expect(sezonaZaDatum(Date.UTC(2027, 6, 31, 22, 30))).toBe(2027);
    expect(sezonaZaDatum(Date.UTC(2027, 8, 1))).toBe(2027);
  });
});

describe("kandidatiSezona", () => {
  it("liga seniora po filtru tenanta, najnovija sezona prva, jednom po sezoni", () => {
    const kandidati = kandidatiSezona([LIGA_2526, KUP_2627, LIGA_2627, KADETI_2627, LIGA_2627], "Treća");

    expect(kandidati.map((k) => [k.natjecanje.id, k.pocetak])).toEqual([
      [2, 2026],
      [1, 2025],
    ]);
  });

  it("bez filtra ili kad mu ništa ne odgovara: seniorsko natjecanje koje nije kup", () => {
    const druga = natjecanje(5, "Druga NL 27/28");

    expect(kandidatiSezona([KUP_2627, KADETI_2627, druga, LIGA_2627], "Treća").map((k) => k.natjecanje.id)).toEqual([2]);
    expect(kandidatiSezona([KUP_2627, KADETI_2627, druga], "Treća").map((k) => k.natjecanje.id)).toEqual([5]);
    expect(kandidatiSezona([KUP_2627, druga], null).map((k) => k.natjecanje.id)).toEqual([5]);
  });

  it("prošla liga iz popisa svih natjecanja, i kad je HNS piše velikim slovima", () => {
    // Ljetna pauza: klupske utakmice nose samo novu sezonu, prošla liga je samo u popisu svih natjecanja.
    const izUtakmica = [LIGA_2627, KADETI_2627];
    const sva = [
      LIGA_2627,
      KUP_2627,
      natjecanje(1, "TREĆA NL CENTAR 25/26"),
      natjecanje(6, "Treća NL Središte juniori 25/26"),
      natjecanje(7, "Treća NL Centar 24/25"),
    ];

    expect(kandidatiSezona([...sva, ...izUtakmica], "Treća").map((k) => [k.natjecanje.id, k.pocetak])).toEqual([
      [2, 2026],
      [1, 2025],
      [7, 2024],
    ]);
  });

  it("prazni podaci", () => {
    expect(kandidatiSezona([], "Treća")).toEqual([]);
  });
});

describe("odaberiSezonu", () => {
  it("prosinac: tekuća sezona ima odigrana kola", () => {
    expect(odaberiSezonu([{ pocetak: 2025, odigrano: 30 }, { pocetak: 2026, odigrano: 15 }])).toEqual({
      pocetak: 2026,
      odigrano: 15,
    });
  });

  it("srpanj i kolovoz prije prvog kola: nova sezona ima samo raspored, prikazuje se prošla", () => {
    expect(odaberiSezonu([{ pocetak: 2027, odigrano: 0 }, { pocetak: 2026, odigrano: 30 }])?.pocetak).toBe(2026);
  });

  it("rujan nakon prvog kola: nova sezona", () => {
    expect(odaberiSezonu([{ pocetak: 2026, odigrano: 30 }, { pocetak: 2027, odigrano: 1 }])?.pocetak).toBe(2027);
  });

  it("samo jedna sezona, ili ni prošla nema odigrano: najnovija", () => {
    expect(odaberiSezonu([{ pocetak: 2027, odigrano: 0 }])?.pocetak).toBe(2027);
    expect(odaberiSezonu([{ pocetak: 2027, odigrano: 0 }, { pocetak: 2026, odigrano: 0 }])?.pocetak).toBe(2027);
  });

  it("prazni podaci", () => {
    expect(odaberiSezonu([])).toBeNull();
  });
});

describe("aktivnaSezona i natjecanjaSezone", () => {
  const ut = (c: Competition | null) => ({ competition: c }) as Match;

  it("nova sezona je aktivna čim HNS objavi njezinu prvu utakmicu, u bilo kojoj kategoriji", () => {
    expect(aktivnaSezona([ut(LIGA_2526), ut(null), ut(natjecanje(9, "1. liga skupina A"))])).toBe(2025);
    expect(aktivnaSezona([ut(LIGA_2526), ut(KADETI_2627)])).toBe(2026);
    expect(aktivnaSezona([])).toBeNull();
  });

  it("sva natjecanja aktivne sezone, svih kategorija, jednom", () => {
    const sva = [LIGA_2526, LIGA_2627, KUP_2627, KADETI_2627, LIGA_2627, natjecanje(0, "bez sezone")];

    expect(natjecanjaSezone(sva, [], 2026).map((c) => c.id)).toEqual([2, 3, 4]);
    expect(natjecanjaSezone(sva, [], 2030)).toEqual([]);
  });

  it("natjecanje bez sezone u nazivu ne nestaje: sezona dolazi iz datuma naših utakmica, po idu", () => {
    const skupina = natjecanje(115624020, "1. liga skupina A");
    const stara = natjecanje(66, "1. liga skupina B");
    const utakmice = [
      { competition: skupina, kickoffAtUtcMs: Date.UTC(2026, 10, 7, 10) },
      { competition: stara, kickoffAtUtcMs: Date.UTC(2024, 9, 1, 10) },
    ] as Match[];

    expect(natjecanjaSezone([LIGA_2627, skupina, stara], utakmice, 2026).map((c) => c.id)).toEqual([2, 115624020]);
  });
});

describe("polozaj", () => {
  const red = (id: number, position: number, points: number) =>
    ({ team: { id }, position, points, highlight: false }) as TeamRanking;

  it("iza prvog", () => {
    expect(polozaj([red(1, 1, 33), red(592, 2, 28), red(3, 3, 27)], 592)).toEqual({
      mjesto: 2,
      bodovi: 28,
      razlika: "−5 do 1. mjesta",
    });
  });

  it("prvi, ispred drugog", () => {
    expect(polozaj([red(592, 1, 30), red(1, 2, 28)], 592)?.razlika).toBe("+2 ispred 2. mjesta");
  });

  it("bodovno izjednačeni s prvim", () => {
    expect(polozaj([red(1, 1, 30), red(592, 2, 30)], 592)?.razlika).toBe("±0 do 1. mjesta");
  });

  it("nismo u tablici ili je prazna", () => {
    expect(polozaj([red(1, 1, 30)], 592)).toBeNull();
    expect(polozaj([], 592)).toBeNull();
  });
});
