import { describe, expect, it } from "vitest";
import type { Competition, Match, PlayerCompetitionRecord } from "@/types/hns";
import type { RosterEntry } from "@/types/roster";
import {
  brojkeKategorije,
  kategorijeKadra,
  odlukaKategorije,
  putanjaKadra,
  spojiKadar,
  zadnjaISljedeca,
  type NastupUPostavi,
} from "./kadar";

const c = (id: number, name: string) => ({ id, name }) as Competition & { id: number };

const SENIORI = c(1, "Treća NL Centar 26/27");
const KUP = c(2, "KUP ZNS-a - SENIORI 26/27");
const JUNIORI = c(3, "PRVA NL CENTAR JUNIORI 26./27.");
const KADETI_1 = c(4, "PRVA NL CENTAR KADETI 26./27.");
const KADETI_2 = c(5, '1. "A" ZNL KADETI 26/27');
const ML_PIONIRI = c(6, '1. "A" ZNL MLAĐI PIONIRI 26/27');
const LIMACI_16 = c(7, '2."B2" ZNL  LIMAČI 26/27 - 2016');
const LIMACI_17 = c(8, '2."B2" ZNL  LIMAČI 26/27 - 2017');

function postava(personId: number, ime: string, polja: Partial<NastupUPostavi> = {}): NastupUPostavi {
  return { personId, ime, broj: null, vratar: false, kickoffMs: Date.UTC(2026, 9, 1), ...polja };
}

function roster(personId: number, displayName: string, polja: Partial<RosterEntry> = {}): RosterEntry {
  return {
    id: personId,
    displayName,
    personId,
    position: "vezni",
    displayOrder: 0,
    jerseyNumber: null,
    captain: false,
    photo: null,
    ...polja,
  };
}

function zapis(id: number, polja: Partial<PlayerCompetitionRecord> = {}): PlayerCompetitionRecord {
  return {
    competition: { id, name: "x" } as Competition,
    matchesPlayed: 2,
    fullMatchesPlayed: 0,
    minutesPlayed: 150,
    goals: 1,
    assists: null,
    penalties: 0,
    ownGoals: 0,
    yellowCards: 0,
    redCards: 0,
    captain: 0,
    ...polja,
  };
}

describe("kategorije kadra", () => {
  it("jednom po uzrastu (kao /utakmice), seniori prvi pa od starije prema mlađoj; seniori su /momcad", () => {
    const kategorije = kategorijeKadra([LIMACI_17, ML_PIONIRI, KADETI_2, KUP, JUNIORI, SENIORI, KADETI_1, LIMACI_16]);

    expect(kategorije.map((k) => [k.naziv, k.slug, k.natjecanja.map((n) => n.id)])).toEqual([
      ["Seniori", "seniori", [2, 1]],
      ["Juniori", "juniori", [3]],
      ["Kadeti", "kadeti", [5, 4]],
      ["Mlađi pioniri", "mladi-pioniri", [6]],
      ["Limači", "limaci", [8, 7]],
    ]);
    expect(kategorije.map(putanjaKadra)).toEqual([
      "/momcad",
      "/momcad/juniori",
      "/momcad/kadeti",
      "/momcad/mladi-pioniri",
      "/momcad/limaci",
    ]);
  });

  it("/momcad/seniori ide 308 na /momcad, nepoznata kategorija 404", () => {
    const kategorije = kategorijeKadra([SENIORI, JUNIORI]);

    expect(odlukaKategorije("juniori", kategorije)).toMatchObject({ vrsta: "prikazi", kategorija: { naziv: "Juniori" } });
    expect(odlukaKategorije("seniori", kategorije)).toEqual({ vrsta: "preusmjeri", putanja: "/momcad" });
    expect(odlukaKategorije("limaci", kategorije)).toEqual({ vrsta: "nema" });
  });
});

describe("brojkeKategorije", () => {
  it("nastupi i golovi kategorije iz zapisa njezinih natjecanja; minute samo kad ih imaju sva", () => {
    const kadeti = new Set([4, 5]);

    expect(brojkeKategorije([zapis(4), zapis(5, { matchesPlayed: 1, goals: 0, minutesPlayed: 80 }), zapis(1)], kadeti)).toEqual({
      nastupi: 3,
      golovi: 1,
      minute: 230,
    });
    expect(brojkeKategorije([zapis(4), zapis(5, { minutesPlayed: null })], kadeti)?.minute).toBeNull();
    expect(brojkeKategorije([zapis(1)], kadeti)).toEqual({ nastupi: 0, golovi: 0, minute: null });
  });
});

describe("spojiKadar", () => {
  it("HNS kadar dopunjen CMS-om po personId: broj, pozicija, kapetan i fotka iz CMS-a", () => {
    const grupe = spojiKadar({
      postave: [postava(10, "Luka Marić", { broj: 7 }), postava(11, "Ivan Horvat", { broj: 1, vratar: true }), postava(11, "Ivan Horvat", { broj: 1 })],
      brojke: new Map([
        [10, { nastupi: 9, golovi: 4, minute: 700 }],
        [11, { nastupi: 12, golovi: 0, minute: 1080 }],
      ]),
      roster: [roster(10, "MARIĆ Luka", { position: "napadac", jerseyNumber: 9, captain: true, photo: { cardUrl: "/m/luka.webp" } as RosterEntry["photo"] })],
      osobe: {},
    });

    expect(grupe.map((g) => g.naziv)).toEqual(["Vratari", "Napad"]);
    expect(grupe[1].clanovi[0]).toMatchObject({
      personId: 10,
      ime: "Luka",
      prezime: "Marić",
      broj: 9,
      kapetan: true,
      fotka: "/m/luka.webp",
      brojke: { nastupi: 9, golovi: 4, minute: 700 },
      putanja: "/igraci/luka-maric-10",
      samoCms: false,
    });
    expect(grupe[0].clanovi[0]).toMatchObject({ broj: 1, pozicija: "Vratar" });
  });

  it("igrač samo u CMS-u ostaje u kadru, s profilom i bez izmišljenih brojki", () => {
    const grupe = spojiKadar({
      postave: [],
      brojke: new Map(),
      roster: [roster(20, "Petar Kos"), roster(21, "Trener Tomić", { position: "trener" }), roster(0, "Bez Ida")],
      osobe: { 20: { ime: "Petar Kos", fotka: null } },
    });
    const clanovi = grupe.flatMap((g) => g.clanovi);

    expect(clanovi.map((c) => [c.prezime, c.samoCms, c.brojke, c.putanja])).toEqual([
      ["Ida", true, null, null],
      ["Kos", true, null, "/igraci/petar-kos-20"],
    ]);
  });

  it("igrač samo s klupe (0 nastupa) nije u kadru; HNS fotka ima prednost", () => {
    const grupe = spojiKadar({
      postave: [postava(30, "Marko Novak"), postava(31, "Klupa Samo")],
      brojke: new Map([
        [30, { nastupi: 2, golovi: 0, minute: null }],
        [31, { nastupi: 0, golovi: 0, minute: null }],
      ]),
      roster: [],
      osobe: { 30: { ime: "Marko Novak", fotka: "/api/images/x" } },
    });

    expect(grupe).toHaveLength(1);
    expect(grupe[0]).toMatchObject({ naziv: "Igrači" });
    expect(grupe[0].clanovi.map((c) => [c.personId, c.fotka])).toEqual([[30, "/api/images/x"]]);
  });

  it("broj s dresa samo kad je isti u svim postavama (barem dvije) i nitko drugi ga ne nosi", () => {
    const n = (personId: number, broj: number) => postava(personId, `Igrač ${personId}`, { broj });
    const grupe = spojiKadar({
      postave: [
        n(1, 7), n(1, 7), n(1, 7), // stalan broj
        n(2, 14), n(2, 5), // mijenja broj
        n(3, 9), // samo jedna postava
        n(4, 12), n(4, 12), n(4, 12), // 12 nose dvojica: ostaje onome s više postava
        n(5, 12), n(5, 12),
        n(6, 10), n(6, 10), // 10 je u CMS-u broj drugog igrača
      ],
      brojke: new Map(),
      roster: [roster(7, "Cms Desetka", { jerseyNumber: 10 })],
      osobe: {},
    });
    const broj = new Map(grupe.flatMap((g) => g.clanovi).map((c) => [c.personId, c.broj]));

    expect(Object.fromEntries(broj)).toEqual({ 1: 7, 2: null, 3: null, 4: 12, 5: null, 6: null, 7: 10 });
  });

  it("igrač bez dohvaćene statistike ostaje, bez brojki; unutar grupe više nastupa prvo pa prezime", () => {
    const grupe = spojiKadar({
      postave: [postava(1, "Ante Zec"), postava(2, "Bruno Abram"), postava(3, "Cvjetko Babić")],
      brojke: new Map([
        [1, { nastupi: 3, golovi: 0, minute: 10 }],
        [2, { nastupi: 3, golovi: 0, minute: 10 }],
      ]),
      roster: [],
      osobe: {},
    });

    expect(grupe[0].clanovi.map((c) => c.prezime)).toEqual(["Abram", "Zec", "Babić"]);
    expect(grupe[0].clanovi[2].brojke).toBeNull();
  });
});

describe("zadnjaISljedeca", () => {
  const m = (id: number, competitionId: number, ms: number, liveStatus: Match["liveStatus"]) =>
    ({ id, competition: { id: competitionId, name: "x" }, kickoffAtUtcMs: ms, liveStatus }) as Match;

  it("zadnja odigrana i prva sljedeća utakmica kategorije", () => {
    const utakmice = [
      m(1, 3, Date.UTC(2026, 9, 1), "PLAYED"),
      m(2, 3, Date.UTC(2026, 10, 1), "PLAYED"),
      m(3, 1, Date.UTC(2026, 10, 2), "PLAYED"),
      m(4, 3, Date.UTC(2027, 2, 7), null),
      m(5, 3, Date.UTC(2027, 2, 1), null),
      m(6, 3, Date.UTC(2026, 10, 20), "CANCELED"),
    ];

    expect(zadnjaISljedeca(utakmice, new Set([3]))).toMatchObject({ zadnja: { id: 2 }, sljedeca: { id: 5 } });
    expect(zadnjaISljedeca([], new Set([3]))).toEqual({ zadnja: null, sljedeca: null });
  });
});
