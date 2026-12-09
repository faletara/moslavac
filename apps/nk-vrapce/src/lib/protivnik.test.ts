import { describe, expect, it } from "vitest";
import type { Match } from "@/types/hns";
import { protivnikBezIndeksa } from "./protivnik";

const POCETAK_SEZONE = Date.UTC(2026, 7, 1);

const OVE_SEZONE = Date.UTC(2026, 9, 10);

const PROSLE_SEZONE = Date.UTC(2026, 2, 1);

function utakmica(id: number, kickoffAtUtcMs: number, liveStatus: Match["liveStatus"] = "PLAYED"): Match {
  // SAFETY: protivnikBezIndeksa čita samo id, kickoffAtUtcMs i liveStatus.
  return { id, kickoffAtUtcMs, liveStatus } as Match;
}

const odluka = (h2h: Match[]) => protivnikBezIndeksa({ h2h, pocetakSezoneMs: POCETAK_SEZONE });

describe("protivnikBezIndeksa", () => {
  it("novi protivnik s jednim susretom ove sezone dobiva noindex (Naftaš Ivanić)", () => {
    expect(odluka([utakmica(1, OVE_SEZONE)])).toBe(true);
  });

  it("dva susreta ove sezone kroz dvije kategorije su i dalje tanka stranica (Pregrada)", () => {
    expect(odluka([utakmica(1, OVE_SEZONE), utakmica(2, OVE_SEZONE)])).toBe(true);
  });

  it("tri odigrana susreta ove sezone dosežu prag", () => {
    expect(odluka([utakmica(1, OVE_SEZONE), utakmica(2, OVE_SEZONE), utakmica(3, OVE_SEZONE)])).toBe(false);
  });

  it("jedan susret prije ove sezone, u bilo kojoj kategoriji, znači indeksiranje (Trnje)", () => {
    expect(odluka([utakmica(1, OVE_SEZONE), utakmica(2, PROSLE_SEZONE)])).toBe(false);
  });

  it("ista utakmica iz H2H dviju kategorija broji se jednom (ml. pioniri vraćaju i pionire)", () => {
    expect(odluka([utakmica(1, OVE_SEZONE), utakmica(2, OVE_SEZONE), utakmica(2, OVE_SEZONE)])).toBe(true);
  });

  it("neodigrane utakmice se ne broje", () => {
    expect(
      odluka([
        utakmica(1, OVE_SEZONE),
        utakmica(2, OVE_SEZONE),
        utakmica(3, Date.UTC(2027, 3, 1), "SCHEDULED"),
        utakmica(4, PROSLE_SEZONE, "CANCELED"),
      ]),
    ).toBe(true);
  });

  it("bez ijednog susreta stranica je tanka", () => {
    expect(odluka([])).toBe(true);
  });
});
