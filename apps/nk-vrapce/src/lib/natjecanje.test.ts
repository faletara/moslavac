import { describe, expect, it } from "vitest";
import type { Competition, CompetitionPlayerStat, Match, TeamRanking } from "@/types/hns";
import {
  bezStrijelaca,
  breadcrumbNatjecanja,
  kartoniIgraca,
  nasIshod,
  nasPolozaj,
  nazivNatjecanja,
  natjecanjeJsonLd,
  naslovNatjecanja,
  odlukaSlugaNatjecanja,
  poveziSProfilima,
  poKolima,
  sidraNatjecanja,
  prethodnoNatjecanje,
  prikazTablice,
  putanjaNatjecanja,
  slugNatjecanja,
} from "./natjecanje";

function natjecanje(id: number, name: string, polja: Partial<Competition> = {}): Competition {
  return { id, name, showStandings: true, active: true, ...polja } as Competition;
}

const LIGA = natjecanje(114608014, "Treća NL Centar 26/27");
const JUNIORI = natjecanje(114975565, "PRVA NL CENTAR JUNIORI 26./27.");
const KUP = natjecanje(117231216, "KUP ZNS-a - SENIORI 26/27", { showStandings: false });

describe("slugNatjecanja", () => {
  it("naziv lige bez sezone, HNS id na kraju", () => {
    expect(slugNatjecanja(LIGA)).toBe("treca-nl-centar-114608014");
    expect(putanjaNatjecanja(LIGA)).toBe("/natjecanja/treca-nl-centar-114608014");
  });

  it("mlađa kategorija nosi uzrast u slugu", () => {
    expect(slugNatjecanja(JUNIORI)).toBe("prva-nl-centar-juniori-114975565");
  });

  it("kup bez suvišnog \"Seniori\"", () => {
    expect(slugNatjecanja(KUP)).toBe("kup-zns-a-117231216");
    expect(nazivNatjecanja(KUP)).toMatchObject({ naziv: "Kup ZNS-a", kategorija: "Seniori" });
  });
});

describe("odlukaSlugaNatjecanja", () => {
  const SEZONA = new Set([114608014, 115624020]);

  it("kanonski slug se prikazuje", () => {
    expect(odlukaSlugaNatjecanja("treca-nl-centar-114608014", LIGA, SEZONA)).toEqual({ vrsta: "prikazi" });
  });

  it("stari naziv ili goli id rade 308 na kanonski", () => {
    const kanonski = { vrsta: "preusmjeri", putanja: "/natjecanja/treca-nl-centar-114608014" };

    expect(odlukaSlugaNatjecanja("114608014", LIGA, SEZONA)).toEqual(kanonski);
    expect(odlukaSlugaNatjecanja("cetvrta-nl-114608014", LIGA, SEZONA)).toEqual(kanonski);
  });

  it("nepoznato natjecanje je 404", () => {
    expect(odlukaSlugaNatjecanja("treca-nl-centar-1", null, SEZONA)).toEqual({ vrsta: "nema" });
  });

  it("natjecanje u kojem Vrapče ne igra aktivnu sezonu je 404, i kad HNS zna za njega", () => {
    const prosla = natjecanje(100580402, "TREĆA NL CENTAR 25/26", { active: false });

    expect(odlukaSlugaNatjecanja("treca-nl-centar-100580402", prosla, SEZONA)).toEqual({ vrsta: "nema" });
  });

  it("natjecanje bez sezone u nazivu ostaje, jer se uparuje po idu", () => {
    const skupina = natjecanje(115624020, "1. liga skupina A");

    expect(odlukaSlugaNatjecanja(slugNatjecanja(skupina), skupina, SEZONA)).toEqual({ vrsta: "prikazi" });
  });
});

describe("naslovNatjecanja", () => {
  it("liga ima tablicu, kup samo utakmice i rezultate", () => {
    expect(naslovNatjecanja(LIGA)).toBe("Treća NL Centar: tablica i utakmice");
    expect(naslovNatjecanja(KUP)).toBe("Kup ZNS-a: utakmice i rezultati");
    expect(naslovNatjecanja(JUNIORI)).toBe("Prva NL Centar, Juniori: tablica i utakmice");
  });
});

const VRAPCE = 592;

function red(id: number, position: number, played: number, points = 0): TeamRanking {
  return {
    team: { id, name: `Klub ${id}` },
    position,
    played,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points,
    highlight: false,
    form: [],
  } as unknown as TeamRanking;
}

/** Liga od četiri kluba (dvokružno: 6 kola), svi s jednakim brojem utakmica. */
function tablica(played: number): TeamRanking[] {
  return [red(1, 1, played, 9), red(VRAPCE, 2, played, 7), red(3, 3, played, 4), red(4, 4, played, 1)];
}

function nasa(round: string, liveStatus: Match["liveStatus"], polja: Partial<Match> = {}): Match {
  return {
    id: Number(round) + 1000,
    round,
    liveStatus,
    homeTeam: { id: VRAPCE, name: "NK Vrapče" },
    awayTeam: { id: 3, name: "Klub 3" },
    score: { home: { current: liveStatus === "PLAYED" ? 1 : null }, away: { current: liveStatus === "PLAYED" ? 0 : null } },
    ...polja,
  } as Match;
}

const LIGA_PROSLA = natjecanje(100580402, "TREĆA NL CENTAR 25/26", { active: false });

describe("prikazTablice", () => {
  it("tekuća sezona s odigranim kolom: \"Nakon N. kola\" i sezona iz naziva", () => {
    const prikaz = prikazTablice({
      natjecanje: LIGA,
      tablica: tablica(5),
      utakmice: [nasa("6", "PLAYED"), nasa("7", "SCHEDULED")],
      prethodno: null,
    });

    expect(prikaz).toMatchObject({ vrsta: "tekuca", naslov: "Nakon 6. kola", sezona: "Sezona 2026./27." });
  });

  it("nova sezona bez odigranog kola zadržava tablicu završene sezone, jasno označenu", () => {
    const prosla = tablica(6);
    const prikaz = prikazTablice({
      natjecanje: LIGA,
      tablica: tablica(0),
      utakmice: [nasa("1", "SCHEDULED")],
      prethodno: { natjecanje: LIGA_PROSLA, tablica: prosla },
    });

    expect(prikaz).toEqual({
      vrsta: "zavrsena",
      naslov: "Završena sezona",
      sezona: "Sezona 2025./26.",
      tablica: prosla,
      natjecanje: LIGA_PROSLA,
    });
  });

  it("bez tablice prošle sezone nova sezona ne pokazuje 0-0-0 tablicu", () => {
    const prikaz = prikazTablice({ natjecanje: LIGA, tablica: tablica(0), utakmice: [], prethodno: null });

    expect(prikaz).toEqual({ vrsta: "prazno", sezona: "Sezona 2026./27." });
  });

  it("natjecanje bez ijedne preostale utakmice je završeno; otkazana se ne čeka", () => {
    const prikaz = prikazTablice({
      natjecanje: LIGA,
      tablica: tablica(6),
      utakmice: [nasa("5", "CANCELED"), nasa("6", "PLAYED")],
      prethodno: null,
    });

    expect(prikaz).toMatchObject({ vrsta: "zavrsena", naslov: "Završena sezona", sezona: "Sezona 2026./27." });
  });

  it("zimska stanka: sve objavljene utakmice odigrane, ali tablica pokazuje da kola ostaju", () => {
    const prikaz = prikazTablice({
      natjecanje: LIGA,
      tablica: tablica(3),
      utakmice: [nasa("1", "PLAYED"), nasa("2", "PLAYED"), nasa("3", "PLAYED")],
      prethodno: null,
    });

    expect(prikaz).toMatchObject({ vrsta: "tekuca", naslov: "Nakon 3. kola" });
  });

  it("odigrana cijela dvokružna liga je završena sezona", () => {
    const prikaz = prikazTablice({
      natjecanje: LIGA,
      tablica: tablica(6),
      utakmice: [nasa("6", "PLAYED")],
      prethodno: null,
    });

    expect(prikaz).toMatchObject({ vrsta: "zavrsena", naslov: "Završena sezona", sezona: "Sezona 2026./27." });
  });

  it("dok nam je ostala utakmica, liga nije završena", () => {
    const prikaz = prikazTablice({
      natjecanje: LIGA,
      tablica: tablica(6),
      utakmice: [nasa("6", "PLAYED"), nasa("7", "SCHEDULED")],
      prethodno: null,
    });

    expect(prikaz).toMatchObject({ vrsta: "tekuca" });
  });

  it("kup nema tablicu", () => {
    expect(prikazTablice({ natjecanje: KUP, tablica: [], utakmice: [], prethodno: null })).toEqual({ vrsta: "nema" });
  });
});

describe("prethodnoNatjecanje", () => {
  const sva = [
    LIGA,
    LIGA_PROSLA,
    natjecanje(100000001, "KUP ZNS-a - SENIORI 25/26", { showStandings: false }),
    natjecanje(100000002, "PRVA NL CENTAR JUNIORI 25./26."),
    natjecanje(100000003, "1.\"A\" ZNL KADETI 25/26"),
    natjecanje(100000004, "PRVA NL CENTAR KADETI 25./26."),
  ];

  it("ista liga prošle sezone", () => {
    expect(prethodnoNatjecanje(sva, LIGA)?.id).toBe(100580402);
    expect(prethodnoNatjecanje(sva, JUNIORI)?.id).toBe(100000002);
  });

  it("nakon promjene ranga: jedina liga iste kategorije prošle sezone", () => {
    const druga = natjecanje(120000001, "DRUGA NL CENTAR JUNIORI 26./27.");
    const bezPrve = sva.filter((c) => c.id !== 100000002);

    expect(prethodnoNatjecanje([...bezPrve, natjecanje(100000009, "1. ZNL JUNIORI 25/26")], druga)?.id).toBe(100000009);
  });

  it("više liga iste kategorije bez iste po nazivu: nema prethodnog", () => {
    expect(prethodnoNatjecanje(sva, natjecanje(120000002, "2. ZNL KADETI 26/27"))).toBeNull();
  });

  it("kup nema prethodnu tablicu", () => {
    expect(prethodnoNatjecanje(sva, KUP)).toBeNull();
  });
});

describe("nasIshod", () => {
  it("pobjeda, neriješeno i poraz iz našeg kuta, i u gostima", () => {
    expect(nasIshod(nasa("1", "PLAYED"), VRAPCE)).toBe("W");
    expect(
      nasIshod(nasa("1", "PLAYED", { homeTeam: { id: 3, name: "Klub 3" }, awayTeam: { id: VRAPCE, name: "NK Vrapče" } } as Partial<Match>), VRAPCE),
    ).toBe("L");
    expect(
      nasIshod(nasa("1", "PLAYED", { score: { home: { current: 2 }, away: { current: 2 } } } as Partial<Match>), VRAPCE),
    ).toBe("D");
  });

  it("kup nakon jedanaesteraca ide pobjedniku raspucavanja", () => {
    const m = nasa("1/8", "PLAYED", {
      score: { home: { current: 1, penalties: 3 }, away: { current: 1, penalties: 4 } },
    } as Partial<Match>);

    expect(nasIshod(m, VRAPCE)).toBe("L");
  });

  it("neodigrana utakmica nema ishod", () => {
    expect(nasIshod(nasa("7", "SCHEDULED"), VRAPCE)).toBeNull();
  });
});

function stat(personId: number, name: string, value: number): CompetitionPlayerStat {
  return { player: { personId, name }, value, team: { id: VRAPCE } } as CompetitionPlayerStat;
}

describe("kartoniIgraca", () => {
  it("žuti i crveni istog igrača u jednom retku, crveni prvi", () => {
    const redovi = kartoniIgraca(
      [stat(1, "Ana Anić", 4), stat(2, "Bero Berić", 2), stat(3, "Cvjetko Cvitić", 5)],
      [stat(2, "Bero Berić", 1)],
    );

    expect(redovi.map((r) => [r.ime, r.zuti, r.crveni])).toEqual([
      ["Bero Berić", 2, 1],
      ["Cvjetko Cvitić", 5, 0],
      ["Ana Anić", 4, 0],
    ]);
  });

  it("igrač samo s crvenim kartonom", () => {
    expect(kartoniIgraca([], [stat(9, "Dino Dinić", 1)])).toEqual([{ personId: 9, ime: "Dino Dinić", zuti: 0, crveni: 1 }]);
  });
});

describe("poveziSProfilima", () => {
  it("ime vodi na profil samo igraču koji ga ima", () => {
    const strijelac = (personId: number) => ({ player: { personId, name: `Igrač ${personId}` }, value: 1 }) as CompetitionPlayerStat;
    const { strijelci, kartoni } = poveziSProfilima(
      {
        strijelci: [strijelac(1), strijelac(2)],
        kartoni: [
          { personId: 1, ime: "Igrač 1", zuti: 1, crveni: 0 },
          { personId: 3, ime: "Igrač 3", zuti: 1, crveni: 0 },
        ],
      },
      [1],
    );

    expect(strijelci.map((s) => s.player?.personId)).toEqual([1, null]);
    expect(strijelci[1].player?.name).toBe("Igrač 2");
    expect(kartoni.map((k) => k.personId)).toEqual([1, null]);
  });
});

describe("bezStrijelaca", () => {
  it("bez odigranih utakmica", () => {
    expect(bezStrijelaca([nasa("1", "SCHEDULED")], VRAPCE)).toBe("bez-utakmica");
  });

  it("odigrano bez našeg gola", () => {
    const m = nasa("1", "PLAYED", { score: { home: { current: 0 }, away: { current: 2 } } } as Partial<Match>);

    expect(bezStrijelaca([m], VRAPCE)).toBe("bez-golova");
  });

  it("zabili smo, a HNS ne vodi strijelce", () => {
    expect(bezStrijelaca([nasa("1", "PLAYED")], VRAPCE)).toBe("bez-evidencije");
  });
});

describe("sidraNatjecanja", () => {
  it("liga ima sva četiri sidra", () => {
    expect(sidraNatjecanja({ imaTablicu: true }).map((s) => s.id)).toEqual(["tablica", "utakmice", "strijelci", "kartoni"]);
  });

  it("kup bez tablice", () => {
    expect(sidraNatjecanja({ imaTablicu: false }).map((s) => s.naziv)).toEqual(["Utakmice", "Strijelci", "Kartoni"]);
  });
});

describe("breadcrumbNatjecanja", () => {
  it("početna, pa natjecanje s kategorijom i kanonskim URL-om", () => {
    expect(breadcrumbNatjecanja(JUNIORI, "https://nk-vrapce.hr/")).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Početna", item: "https://nk-vrapce.hr/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "Prva NL Centar, Juniori",
          item: "https://nk-vrapce.hr/natjecanja/prva-nl-centar-juniori-114975565",
        },
      ],
    });
  });
});

describe("poKolima", () => {
  it("liga ide po kolu, i kad je zaostala utakmica odigrana kasnije", () => {
    const dan = (d: number) => Date.UTC(2026, 8, d, 15);
    const kola = poKolima([
      nasa("2", "PLAYED", { kickoffAtUtcMs: dan(13) }),
      nasa("1", "PLAYED", { kickoffAtUtcMs: dan(30) }),
      nasa("3", "SCHEDULED", { kickoffAtUtcMs: dan(20) }),
      nasa("2", "PLAYED", { kickoffAtUtcMs: dan(13) }),
    ]);

    expect(kola.map((m) => m.round)).toEqual(["1", "2", "3"]);
  });

  it("kup ide po početku", () => {
    const kola = poKolima([
      nasa("1/8F", "PLAYED", { id: 2, kickoffAtUtcMs: Date.UTC(2026, 9, 21) }),
      nasa("1/16F", "PLAYED", { id: 1, kickoffAtUtcMs: Date.UTC(2026, 9, 7) }),
    ]);

    expect(kola.map((m) => m.round)).toEqual(["1/16F", "1/8F"]);
  });
});

describe("nasPolozaj", () => {
  it("mjesto, bodovi i forma našeg reda iz prikazane tablice", () => {
    const redovi = tablica(5);

    redovi[1] = { ...redovi[1], form: ["W", "D", "L", "W", "W"] };

    const prikaz = prikazTablice({ natjecanje: LIGA, tablica: redovi, utakmice: [nasa("5", "PLAYED")], prethodno: null });

    expect(nasPolozaj(prikaz, VRAPCE)).toEqual({ mjesto: 2, bodovi: 7, forma: ["W", "D", "L", "W", "W"] });
  });

  it("bez tablice ili bez našeg reda nema položaja", () => {
    expect(nasPolozaj({ vrsta: "nema" }, VRAPCE)).toBeNull();
    expect(nasPolozaj({ vrsta: "prazno", sezona: "Sezona 2026./27." }, VRAPCE)).toBeNull();

    const prikaz = prikazTablice({ natjecanje: LIGA, tablica: tablica(5), utakmice: [nasa("5", "PLAYED")], prethodno: null });

    expect(nasPolozaj(prikaz, 999)).toBeNull();
  });
});

describe("natjecanjeJsonLd", () => {
  it("SportsEvent sezone s našim utakmicama kao subEvent, od prve do zadnje", () => {
    const prva = nasa("1", "PLAYED", { kickoffAtUtcMs: Date.UTC(2026, 7, 29, 15), homeTeam: { id: VRAPCE, name: "NK Vrapče" } as Match["homeTeam"] });
    const zadnja = nasa("2", "SCHEDULED", { kickoffAtUtcMs: Date.UTC(2026, 10, 14, 23) });
    const skrivena = nasa("3", "SCHEDULED", { allowDetail: false, kickoffAtUtcMs: Date.UTC(2026, 9, 1, 13) });
    const jsonLd = natjecanjeJsonLd(LIGA, [zadnja, prva, skrivena], "https://nk-vrapce.hr");

    expect(jsonLd).toMatchObject({
      "@context": "https://schema.org",
      "@type": "SportsEvent",
      name: "Treća NL Centar, sezona 2026./27.",
      url: "https://nk-vrapce.hr/natjecanja/treca-nl-centar-114608014",
      sport: "Football",
      startDate: "2026-08-29",
      endDate: "2026-11-15",
      organizer: { "@id": "https://nk-vrapce.hr/#organization" },
    });
    expect(jsonLd?.subEvent?.map((e) => e.url)).toEqual([
      "https://nk-vrapce.hr/utakmice/vrapce-klub-3-2026-08-29-1001",
      "https://nk-vrapce.hr/utakmice/vrapce-klub-3-2026-11-15-1002",
    ]);
  });

  it("bez utakmica s terminom nema JSON-LD-a", () => {
    expect(natjecanjeJsonLd(LIGA, [nasa("1", "SCHEDULED", { kickoffAtUtcMs: null })], "https://nk-vrapce.hr")).toBeNull();
  });
});
