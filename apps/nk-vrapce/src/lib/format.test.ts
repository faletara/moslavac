import { describe, expect, it } from "vitest";
import { naslovVijesti, shortTeamName } from "./format";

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
