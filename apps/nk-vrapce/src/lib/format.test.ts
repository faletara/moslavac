import { describe, expect, it } from "vitest";
import { competitionLabel, naslovVijesti, shortTeamName } from "./format";

describe("naslovVijesti", () => {
  it("skupi razmaknuta slova i verzal pretvori u rečenicu", () => {
    expect(naslovVijesti("L U D I L O   U   V R A P Č U ")).toBe("Ludilo u Vrapču");
    expect(naslovVijesti("VELIKA POBJEDA U ZAPREŠIĆU! ")).toBe("Velika pobjeda u Zaprešiću!");
  });

  it("obični naslov ne dira", () => {
    expect(naslovVijesti("Prvi koraci Split 2026.: naše generacije")).toBe("Prvi koraci Split 2026.: naše generacije");
  });
});

describe("shortTeamName", () => {
  it("skida i dvostruke prefikse", () => {
    expect(shortTeamName("ŠNM NK Naftaš Ivanić")).toBe("Naftaš Ivanić");
    expect(shortTeamName("GSNK Mladost Petrinja")).toBe("Mladost Petrinja");
    expect(shortTeamName("GNK Tigar Sveta Nedelja")).toBe("Tigar Sveta Nedelja");
    expect(shortTeamName("NK Zagorec (Kr)")).toBe("Zagorec (Kr)");
  });

  it("hrvatski športski prefiks", () => {
    expect(shortTeamName("HNŠK Moslavina")).toBe("Moslavina");
  });
});

describe("competitionLabel s punim godinama sezone", () => {
  it("statistika igrača: \"2026./2027.\" i \"2025/2026\" su sezona, ne godište", () => {
    expect(competitionLabel("PRVA NL CENTAR JUNIORI 2026./2027.")).toMatchObject({ category: "Juniori", competition: "Prva NL Centar" });
    expect(competitionLabel("PRVA NL CENTAR KADETI 2025/2026")).toMatchObject({ category: "Kadeti", godiste: null });
    expect(competitionLabel("TREĆA NL CENTAR 2025/2026")).toMatchObject({ category: "Seniori", competition: "Treća NL Centar" });
    expect(competitionLabel('2."B2" ZNL  LIMAČI 26/27 - 2017')).toMatchObject({ category: "Limači 2017." });
  });
});
