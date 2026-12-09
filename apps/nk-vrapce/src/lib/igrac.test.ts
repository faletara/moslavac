import { describe, expect, it } from "vitest";
import { adaptPlayerAppearance, adaptPlayerCompetitionRecord } from "@/lib/hns/adapters";
import type { Competition, HnsMatch, HnsPlayerCompetitionStats, PlayerAppearance, PlayerCompetitionRecord } from "@/types/hns";
import nastupiPionira from "./uzorci/player-matches-717382.json";
import statistikaPionira from "./uzorci/player-stats-717382.json";
import statistikaSeniora from "./uzorci/player-stats-210819.json";
import {
  breadcrumbIgraca,
  odlukaSlugaIgraca,
  personJsonLd,
  profilIgraca,
  putanjaIgraca,
  rangKategorije,
  slugIgraca,
} from "./igrac";

const zapisiSeniora = (statistikaSeniora.stats as unknown as HnsPlayerCompetitionStats[]).map(adaptPlayerCompetitionRecord);
const zapisiPionira = (statistikaPionira.stats as unknown as HnsPlayerCompetitionStats[]).map(adaptPlayerCompetitionRecord);
const nastupiPioniraIzHns = (nastupiPionira.result as unknown as HnsMatch[]).map(adaptPlayerAppearance);

function zapis(id: number, name: string, polja: Partial<PlayerCompetitionRecord> = {}): PlayerCompetitionRecord {
  return {
    competition: { id, name } as Competition,
    matchesPlayed: 3,
    fullMatchesPlayed: 1,
    minutesPlayed: 200,
    goals: 1,
    assists: null,
    penalties: 0,
    ownGoals: 0,
    yellowCards: 1,
    redCards: 0,
    captain: 0,
    ...polja,
  };
}

function nastup(id: number, competitionId: number, kickoffAtUtcMs: number, polja: Partial<PlayerAppearance> = {}): PlayerAppearance {
  return {
    match: {
      id,
      kickoffAtUtcMs,
      competition: { id: competitionId, name: "x" },
      homeTeam: { id: 592, name: "NK Vrapče" },
      awayTeam: { id: 591, name: "NK Trešnjevka" },
      score: { home: { current: 2 }, away: { current: 1 } },
      liveStatus: "PLAYED",
      teamResult: "W",
      teamSide: "home",
      allowDetail: true,
    } as PlayerAppearance["match"],
    minutesPlayed: 90,
    goals: 0,
    assists: null,
    penalties: 0,
    ownGoals: 0,
    yellowCard: false,
    secondYellow: false,
    redCard: false,
    ...polja,
  };
}

describe("slug igrača", () => {
  it("ime-prezime-personId, bez dijakritika", () => {
    expect(slugIgraca({ personId: 210819, ime: "Andrej Šaronja" })).toBe("andrej-saronja-210819");
    expect(putanjaIgraca({ personId: 210819, ime: "ĐURO ŽIVKOVIĆ" })).toBe("/igraci/duro-zivkovic-210819");
  });

  it("kanonski slug se prikazuje, stari ili krivi ide 308 na kanonski, nepoznat igrač 404", () => {
    const igrac = { personId: 210819, ime: "Andrej Šaronja" };

    expect(odlukaSlugaIgraca("andrej-saronja-210819", igrac)).toEqual({ vrsta: "prikazi" });
    expect(odlukaSlugaIgraca("210819", igrac)).toEqual({ vrsta: "preusmjeri", putanja: "/igraci/andrej-saronja-210819" });
    expect(odlukaSlugaIgraca("a-saronja-210819", igrac)).toEqual({ vrsta: "preusmjeri", putanja: "/igraci/andrej-saronja-210819" });
    expect(odlukaSlugaIgraca("andrej-saronja-210819", null)).toEqual({ vrsta: "nema" });
  });
});

describe("rangKategorije", () => {
  it("seniori prvi, zatim od starije prema mlađoj kategoriji", () => {
    const redom = ["Mlađi pioniri", "Kadeti", "Seniori", "Limači", "Pioniri", "Juniori"].sort(
      (a, b) => rangKategorije(a) - rangKategorije(b),
    );

    expect(redom).toEqual(["Seniori", "Juniori", "Kadeti", "Pioniri", "Mlađi pioniri", "Limači"]);
  });
});

describe("profilIgraca", () => {
  it("blokovi aktivne sezone: seniorska liga, pa kup, pa juniori; bez zbroja kroz natjecanja", () => {
    const profil = profilIgraca({
      zapisi: [
        zapis(3, "PRVA NL CENTAR JUNIORI 2026./2027.", { matchesPlayed: 9 }),
        zapis(2, "KUP ZNS-a - SENIORI 26/27", { matchesPlayed: 1 }),
        zapis(1, "Treća nogometna liga Centar 26/27", { matchesPlayed: 4 }),
      ],
      nastupi: [],
      natjecanja: [],
      aktivnaSezona: 2026,
    });

    expect(profil.blokovi.map((b) => b.natjecanje.id)).toEqual([1, 2, 3]);
    expect(profil.blokovi.map((b) => b.kategorija)).toEqual(["Seniori", "Seniori", "Juniori"]);
    expect(profil.blokovi.map((b) => b.brojke.nastupi)).toEqual([4, 1, 9]);
    expect(profil).not.toHaveProperty("ukupno");
  });

  it("naziv i kategorija dolaze iz popisa natjecanja po idu, ne iz naziva u statistici", () => {
    const profil = profilIgraca({
      zapisi: [zapis(114975565, "PRVA NL CENTAR JUNIORI 2026./2027.")],
      nastupi: [],
      natjecanja: [{ id: 114975565, name: "PRVA NL CENTAR JUNIORI 26./27." } as Competition],
      aktivnaSezona: 2026,
    });

    expect(profil.blokovi[0]).toMatchObject({ naziv: "Prva NL Centar", kategorija: "Juniori", sezona: "Sezona 2026./27." });
  });

  it("stvarni senior: dva bloka ove sezone, ostalo u prethodnim sezonama, najnovije prve", () => {
    const profil = profilIgraca({ zapisi: zapisiSeniora, nastupi: [], natjecanja: [], aktivnaSezona: 2026 });

    expect(profil.blokovi.map((b) => b.natjecanje.id)).toEqual([114608014, 117231216]);
    expect(profil.blokovi[0].brojke).toEqual({ nastupi: 10, minute: 675, golovi: 0, zuti: 0, crveni: 1 });
    expect(profil.prethodne.map((b) => b.sezona)).toEqual([
      "Sezona 2025./26.",
      "Sezona 2025./26.",
      "Sezona 2024./25.",
      "Sezona 2024./25.",
      "Sezona 2023./24.",
      "Sezona 2023./24.",
      "Sezona 2023./24.",
    ]);
    // unutar sezone seniori prvi, juniorski nastup 23/24 iza seniorske lige i kupa
    expect(profil.prethodne.slice(-3).map((b) => b.kategorija)).toEqual(["Seniori", "Seniori", "Juniori"]);
  });

  it("stvarni pionir: minute koje HNS ne šalje ostaju null, nikad 0", () => {
    const profil = profilIgraca({
      zapisi: zapisiPionira,
      nastupi: nastupiPioniraIzHns,
      natjecanja: [],
      aktivnaSezona: 2026,
    });

    expect(profil.blokovi.map((b) => b.natjecanje.id)).toEqual([114507649, 114955931]);
    expect(profil.blokovi[0].brojke.minute).toBeNull();
    expect(profil.blokovi[0].nastupi).toHaveLength(4);
    expect(profil.blokovi[0].nastupi.every((n) => n.minute === null)).toBe(true);
    expect(profil.blokovi[1].nastupi).toHaveLength(1);
  });

  it("nastupi po natjecanju, najnoviji prvi, s ishodom iz igračeva kuta i poveznicom na utakmicu", () => {
    const profil = profilIgraca({
      zapisi: [zapis(1, "Treća NL Centar 26/27")],
      nastupi: [
        nastup(10, 1, Date.UTC(2026, 8, 1), { goals: 2 }),
        nastup(11, 1, Date.UTC(2026, 9, 1), { minutesPlayed: null, yellowCard: true }),
        nastup(12, 99, Date.UTC(2026, 9, 2)),
        // HNS vraća i utakmice na klupi: 0 minuta znači da nije ušao
        nastup(13, 1, Date.UTC(2026, 9, 8), { minutesPlayed: 0 }),
      ],
      natjecanja: [],
      aktivnaSezona: 2026,
    });
    const [prvi, drugi] = profil.blokovi[0].nastupi;

    expect(profil.blokovi[0].nastupi.map((n) => n.utakmica.id)).toEqual([11, 10]);
    expect(prvi).toMatchObject({ minute: null, golovi: 0, zuti: true, ishod: "W" });
    expect(prvi.putanja).toBe("/utakmice/vrapce-tresnjevka-2026-10-01-11");
    expect(drugi).toMatchObject({ minute: 90, golovi: 2, zuti: false });
  });

  it("natjecanje bez sezone u nazivu uzima sezonu iz datuma nastupa", () => {
    const profil = profilIgraca({
      zapisi: [zapis(115624020, "1. liga skupina A")],
      nastupi: [nastup(1, 115624020, Date.UTC(2026, 10, 7))],
      natjecanja: [],
      aktivnaSezona: 2026,
    });

    expect(profil.blokovi.map((b) => b.natjecanje.id)).toEqual([115624020]);
  });

  it("zapis bez ijednog nastupa se ne prikazuje", () => {
    const profil = profilIgraca({
      zapisi: [zapis(1, "Treća NL Centar 26/27", { matchesPlayed: 0 })],
      nastupi: [],
      natjecanja: [],
      aktivnaSezona: 2026,
    });

    expect(profil.blokovi).toEqual([]);
    expect(profil.prethodne).toEqual([]);
  });
});

describe("JSON-LD igrača", () => {
  it("Person s klubom i fotografijom, breadcrumbs kroz momčad", () => {
    const igrac = { personId: 210819, ime: "Andrej Šaronja" };

    expect(personJsonLd(igrac, { baseUrl: "https://nkvrapce.hr/", klub: "NK Vrapče", fotka: "/api/images/abc" })).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Andrej Šaronja",
      url: "https://nkvrapce.hr/igraci/andrej-saronja-210819",
      image: "https://nkvrapce.hr/api/images/abc",
      memberOf: { "@type": "SportsTeam", name: "NK Vrapče", sport: "Football", url: "https://nkvrapce.hr/" },
    });
    expect(breadcrumbIgraca(igrac, { naziv: "Juniori", putanja: "/momcad/juniori" }, "https://nkvrapce.hr").itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Početna", item: "https://nkvrapce.hr/" },
      { "@type": "ListItem", position: 2, name: "Juniori", item: "https://nkvrapce.hr/momcad/juniori" },
      { "@type": "ListItem", position: 3, name: "Andrej Šaronja", item: "https://nkvrapce.hr/igraci/andrej-saronja-210819" },
    ]);
  });
});
