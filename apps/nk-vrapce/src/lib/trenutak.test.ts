import { describe, expect, it } from "vitest";
import type { HnsLiveStatus, Match } from "@/types/hns";
import { odaberiRaspored, sljedecaSeniora, stanjeHeroja, zadnjaSeniora } from "./trenutak";

const SENIORI = "Treća NL Centar 26/27";
const KADETI = '1."A" ZNL  KADETI 26/27';

/** Zagrebački datum i sat u prosincu (UTC+1) → ms. */
function zg(datum: string, sat = 12, minuta = 0): number {
  const [g, m, d] = datum.split("-").map(Number);

  return Date.UTC(g, m - 1, d, sat - 1, minuta);
}

let sljedeciId = 1;

function utakmica(kickoff: number, status: HnsLiveStatus, natjecanje = SENIORI): Match {
  return {
    id: sljedeciId++,
    kickoffAtUtcMs: kickoff,
    liveStatus: status,
    competition: { name: natjecanje },
    score: { home: { current: status === "SCHEDULED" ? null : 1 }, away: { current: 0 } },
  } as Match;
}

// Zadnja utakmica seniora: subota 28. 11. u 14:00; sljedeća: subota 12. 12. u 14:00.
const ZADNJA = utakmica(zg("2026-11-28", 14), "PLAYED");
const SLJEDECA = utakmica(zg("2026-12-12", 14), "SCHEDULED");

describe("stanjeHeroja", () => {
  it("prosinac, sedam dana od zadnje i pet do sljedeće: veća je sljedeća", () => {
    const stanje = stanjeHeroja({ zadnja: ZADNJA, sljedeca: SLJEDECA, nowMs: zg("2026-12-07", 15) });

    expect(stanje).toMatchObject({ vrsta: "sljedeca", utakmica: SLJEDECA, dan: null, uz: ZADNJA });
  });

  it("prosinac bez rasporeda nakon pauze: zadnja je veća", () => {
    const stanje = stanjeHeroja({ zadnja: ZADNJA, sljedeca: null, nowMs: zg("2026-12-07", 15) });

    expect(stanje).toEqual({ vrsta: "zadnja", utakmica: ZADNJA, uz: null });
  });

  it("dan prije utakmice: najava Sutra", () => {
    const stanje = stanjeHeroja({ zadnja: ZADNJA, sljedeca: SLJEDECA, nowMs: zg("2026-12-11", 9) });

    expect(stanje).toMatchObject({ vrsta: "sljedeca", dan: "sutra" });
  });

  it("dan utakmice prije početka: najava Danas", () => {
    const stanje = stanjeHeroja({ zadnja: ZADNJA, sljedeca: SLJEDECA, nowMs: zg("2026-12-12", 10) });

    expect(stanje).toMatchObject({ vrsta: "sljedeca", dan: "danas" });
  });

  it("utakmica u tijeku s HNS statusom RUNNING: uživo", () => {
    const uzivo = { ...SLJEDECA, liveStatus: "RUNNING" } as Match;
    const stanje = stanjeHeroja({ zadnja: ZADNJA, sljedeca: uzivo, nowMs: zg("2026-12-12", 14, 50) });

    expect(stanje).toEqual({ vrsta: "uzivo", utakmica: uzivo });
  });

  it("utakmica u tijeku bez statusa uživo: najava ostaje do kraja", () => {
    const stanje = stanjeHeroja({ zadnja: ZADNJA, sljedeca: SLJEDECA, nowMs: zg("2026-12-12", 15) });

    expect(stanje).toMatchObject({ vrsta: "sljedeca", dan: "danas" });
  });

  it("dva dana poslije: veliki rezultat, sljedeća uz njega", () => {
    const odigrana = { ...SLJEDECA, liveStatus: "PLAYED" } as Match;
    const iduca = utakmica(zg("2026-12-19", 14), "SCHEDULED");
    const stanje = stanjeHeroja({ zadnja: odigrana, sljedeca: iduca, nowMs: zg("2026-12-14", 18) });

    expect(stanje).toEqual({ vrsta: "zadnja", utakmica: odigrana, uz: iduca });
  });

  it("srpanj, nova sezona još bez rasporeda: zadnja utakmica prošle sezone", () => {
    const svibanj = utakmica(Date.UTC(2027, 4, 29, 15), "PLAYED");
    const stanje = stanjeHeroja({ zadnja: svibanj, sljedeca: null, nowMs: Date.UTC(2027, 6, 15, 10) });

    expect(stanje).toEqual({ vrsta: "zadnja", utakmica: svibanj, uz: null });
  });

  it("rujan nakon prvog kola: rezultat, a sljedeća uz njega", () => {
    const prvoKolo = utakmica(Date.UTC(2027, 7, 29, 15), "PLAYED");
    const drugoKolo = utakmica(Date.UTC(2027, 8, 5, 15), "SCHEDULED");
    const stanje = stanjeHeroja({ zadnja: prvoKolo, sljedeca: drugoKolo, nowMs: Date.UTC(2027, 8, 1, 10) });

    expect(stanje).toMatchObject({ vrsta: "zadnja", utakmica: prvoKolo, uz: drugoKolo });
  });

  it("bez ijedne utakmice: prazno", () => {
    expect(stanjeHeroja({ zadnja: null, sljedeca: null, nowMs: zg("2026-12-07") })).toEqual({ vrsta: "prazno" });
  });
});

describe("zadnjaSeniora i sljedecaSeniora", () => {
  const kadeti = utakmica(zg("2026-12-08", 12), "SCHEDULED", KADETI);
  const odgodjena = utakmica(zg("2026-12-09", 14), "POSTPONED");
  const davnoZapela = utakmica(zg("2026-12-05", 9), "SCHEDULED");
  const sve = [ZADNJA, SLJEDECA, kadeti, odgodjena, davnoZapela];

  it("samo seniori, bez otkazanih i bez utakmica koje su davno trebale završiti", () => {
    expect(zadnjaSeniora(sve)).toBe(ZADNJA);
    expect(sljedecaSeniora(sve, zg("2026-12-07", 15))).toBe(SLJEDECA);
  });

  it("utakmica koja je počela prije sat vremena još je sljedeća", () => {
    expect(sljedecaSeniora(sve, zg("2026-12-12", 15))).toBe(SLJEDECA);
    expect(sljedecaSeniora(sve, zg("2026-12-12", 18))).toBeNull();
  });

  it("prazni podaci", () => {
    expect(zadnjaSeniora([])).toBeNull();
    expect(sljedecaSeniora([], zg("2026-12-07"))).toBeNull();
  });
});

describe("odaberiRaspored", () => {
  const sad = zg("2026-12-07", 15);

  it("neodigrane utakmice svih uzrasta u sljedećih 7 dana", () => {
    const kadeti = utakmica(zg("2026-12-08", 12), "SCHEDULED", KADETI);
    const daleko = utakmica(zg("2026-12-20", 12), "SCHEDULED", KADETI);

    expect(odaberiRaspored([daleko, SLJEDECA, kadeti, ZADNJA], sad)).toEqual({
      vrsta: "raspored",
      utakmice: [kadeti, SLJEDECA],
    });
  });

  it("bez utakmica u tjednu: rezultati zadnjih 7 dana", () => {
    const juniori = utakmica(zg("2026-12-06", 11), "PLAYED", KADETI);
    const kasnije = utakmica(zg("2027-03-13", 12), "SCHEDULED");

    expect(odaberiRaspored([ZADNJA, juniori, kasnije], sad)).toEqual({ vrsta: "rezultati", utakmice: [juniori] });
  });

  it("bez ičega u ±7 dana: pet najbližih neodigranih", () => {
    const ozujak = Array.from({ length: 7 }, (_, i) => utakmica(zg("2027-03-13", 9 + i), "SCHEDULED", KADETI));
    const raspored = odaberiRaspored([ZADNJA, ...ozujak.toReversed()], sad);

    expect(raspored?.vrsta).toBe("raspored");
    expect(raspored?.utakmice).toEqual(ozujak.slice(0, 5));
  });

  it("bez utakmica nema sekcije", () => {
    expect(odaberiRaspored([], sad)).toBeNull();
    expect(odaberiRaspored([ZADNJA], sad)).toBeNull();
  });
});
