import { describe, expect, it } from "vitest";
import type { Match } from "@/types/hns";
import { kontekstHeroja } from "./kontekst";

// SAFETY: kontekstHeroja čita samo natjecanje i početak utakmice.
const utakmica = (name: string | null, kickoffAtUtcMs: number | null) =>
  ({ competition: name ? { name } : null, kickoffAtUtcMs }) as Match;

// 28. 11. 2026. u 14:00 po zagrebačkom vremenu (subota)
const SUBOTA = Date.UTC(2026, 10, 28, 13);

describe("kontekstHeroja", () => {
  it("zadnja: oznaka, seniori, dan i liga bez sezone", () => {
    expect(kontekstHeroja("zadnja", utakmica("TREĆA NL CENTAR 26/27", SUBOTA))).toEqual(["Zadnja", "Seniori", "Sub 28. 11.", "Treća NL Centar"]);
  });

  it("sljedeća: bez dana, jer ga najava već nosi velikim slovima", () => {
    expect(kontekstHeroja("sljedeca", utakmica("KUP ZNS-a - SENIORI 26/27", SUBOTA))).toEqual(["Sljedeća", "Seniori", "KUP ZNS-a"]);
  });

  it("što nema, otpada", () => {
    expect(kontekstHeroja("zadnja", utakmica(null, null))).toEqual(["Zadnja", "Seniori"]);
  });
});
