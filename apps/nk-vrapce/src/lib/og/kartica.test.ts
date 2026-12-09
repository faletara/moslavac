import { describe, expect, it } from "vitest";
import type { Match } from "@/types/hns";
import { imeTima, naslovKartice, naslovNatjecanja, sredinaUtakmice, vrhUtakmice } from "./kartica";

function utakmica(polja: Partial<Match> = {}): Match {
  // SAFETY: kartica čita samo polja navedena ovdje; ostatak HNS utakmice joj ne treba.
  return {
    id: 114648775,
    homeTeam: { name: "NK Trešnjevka" },
    awayTeam: { name: "NK Vrapče" },
    // Subota 28. 11. 2026. u 9:45 po zagrebačkom vremenu.
    kickoffAtUtcMs: Date.UTC(2026, 10, 28, 8, 45),
    liveStatus: "PLAYED",
    competition: { name: "Treća NL Centar 26/27" },
    round: "15",
    score: { home: { current: 1, half: 0 }, away: { current: 3, half: 0 } },
    ...polja,
  } as Match;
}

describe("sredinaUtakmice", () => {
  it("odigrana: rezultat na pločicama i natpis Kraj", () => {
    expect(sredinaUtakmice(utakmica())).toEqual({ vrsta: "rezultat", doma: 1, gost: 3, natpis: "Kraj" });
  });

  it("u tijeku: trenutni rezultat i minuta", () => {
    const m = utakmica({ liveStatus: "RUNNING", currentMinute: "67'" });

    expect(sredinaUtakmice(m)).toEqual({ vrsta: "rezultat", doma: 1, gost: 3, natpis: "Uživo 67'" });
  });

  it("najava: dan, datum i satnica umjesto rezultata", () => {
    // SAFETY: utakmica bez rezultata nosi prazne strane, kao HNS prije početka.
    const m = utakmica({ liveStatus: null, score: { home: {}, away: {} } as Match["score"] });

    expect(sredinaUtakmice(m)).toEqual({ vrsta: "termin", dan: "Sub 28. 11.", sat: "9:45", natpis: "Najava" });
  });

  it("najava bez satnice (HNS upiše ponoć) i bez termina", () => {
    const bezSata = utakmica({ liveStatus: null, kickoffAtUtcMs: Date.UTC(2026, 10, 27, 23, 0) });
    const bezTermina = utakmica({ liveStatus: null, kickoffAtUtcMs: null });

    expect(sredinaUtakmice(bezSata)).toMatchObject({ vrsta: "termin", dan: "Sub 28. 11.", sat: null });
    expect(sredinaUtakmice(bezTermina)).toMatchObject({ vrsta: "termin", dan: null, sat: null });
  });
});

describe("imeTima", () => {
  it("kratko ime bez kratica, slovo se smanjuje s duljinom", () => {
    expect(imeTima("NK Vrapče")).toEqual({ tekst: "Vrapče", velicina: 64 });
    expect(imeTima("NK Lokomotiva (Z)")).toEqual({ tekst: "Lokomotiva", velicina: 52 });
    expect(imeTima("NK Trešnjevka")).toEqual({ tekst: "Trešnjevka", velicina: 52 });
    expect(imeTima("NK Hrvatski dragovoljac")).toEqual({ tekst: "Hrvatski dragovoljac", velicina: 40 });
    expect(imeTima("NK Trnje Zagreb")).toEqual({ tekst: "Trnje Zagreb", velicina: 52 });
  });
});

describe("vrhUtakmice", () => {
  it("kategorija, liga i kolo kao na heroju utakmice", () => {
    expect(vrhUtakmice(utakmica())).toEqual({ kategorija: "Seniori", stavke: ["Treća NL Centar", "15. kolo"] });
  });

  it("mlađa kategorija s godištem, kolo kupa čitljivo", () => {
    // SAFETY: oznaka natjecanja čita samo naziv.
    const m = utakmica({ competition: { name: '2."B2" ZNL  LIMAČI 26/27 - 2017' } as Match["competition"], round: "1/8F" });

    expect(vrhUtakmice(m)).toEqual({ kategorija: "Limači 2017.", stavke: ["2. B2 ZNL", "1/8 finala"] });
  });
});

describe("naslovKartice", () => {
  it("kratak naslov veliko, dulji manje", () => {
    expect(naslovKartice("Pobjeda u Rakitju")).toEqual({ tekst: "Pobjeda u Rakitju", velicina: 76 });
    expect(naslovKartice("Seniori slavili u Rakitju, juniori remizirali kod kuće")).toEqual({
      tekst: "Seniori slavili u Rakitju, juniori remizirali kod kuće",
      velicina: 60,
    });
  });

  it("predug naslov se skrati na granici riječi", () => {
    const dug =
      "Seniori slavili u Rakitju, juniori remizirali kod kuće, a kadeti i pioniri odigrali su dvije utakmice u istom danu na Vrapču";

    expect(naslovKartice(dug)).toEqual({
      tekst: "Seniori slavili u Rakitju, juniori remizirali kod kuće, a kadeti i pioniri odigrali su…",
      velicina: 48,
    });
  });

  it("višestruki razmaci iz CMS-a postaju jedan", () => {
    expect(naslovKartice("Limači  predstavljali   klub").tekst).toBe("Limači predstavljali klub");
  });

  it("naslov u verzalu postaje rečenica, kao na stranici", () => {
    expect(naslovKartice("POBJEDA U RAKITJU").tekst).toBe("Pobjeda u rakitju");
  });
});

describe("naslovNatjecanja", () => {
  it("golemi naslov kao na heroju natjecanja, dulji naziv manjim slovom", () => {
    expect(naslovNatjecanja("Treća NL Centar")).toBe(112);
    expect(naslovNatjecanja("Kup Nogometnog saveza Zagreba")).toBe(64);
    expect(naslovNatjecanja("1. ZNL Juniori Zagreb")).toBe(88);
  });
});
