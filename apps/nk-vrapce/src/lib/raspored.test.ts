import { describe, expect, it } from "vitest";
import type { Competition, Match } from "@/types/hns";
import {
  jeKategorija,
  kategorijaUtakmice,
  kategorijeRasporeda,
  ligaKategorije,
  ligaTablice,
  metaRasporeda,
  rasporedJsonLd,
  rasporedStranice,
} from "./raspored";

const SENIORI = "Treća NL Centar 26/27";
const JUNIORI = '1."A" ZNL JUNIORI 26/27';
const KADETI = '1."A" ZNL KADETI 26/27';
const MLADI_PIONIRI = "2. ZNL MLAĐI PIONIRI 26/27";
const LIMACI_17 = '2."B2" ZNL  LIMAČI 26/27 - 2017';
const LIMACI_18 = '2."B2" ZNL  LIMAČI 26/27 - 2018';

let sljedeciId = 1;

function utakmica(natjecanje: string, polja: Partial<Match> = {}): Match {
  return {
    id: sljedeciId++,
    homeTeam: { id: 1, name: "NK Vrapče" },
    awayTeam: { id: 2, name: "NK Trešnjevka" },
    kickoffAtUtcMs: Date.UTC(2026, 11, 6, 10, 0),
    liveStatus: "PLAYED",
    competition: { id: 9, name: natjecanje },
    score: { home: { current: 2, half: 1 }, away: { current: 1, half: 0 } },
    allowDetail: true,
    ...polja,
  } as Match;
}

describe("kategorija iz naziva natjecanja", () => {
  it("uzrast iz HNS naziva, godišta jedne kategorije dijele stranicu", () => {
    expect(kategorijaUtakmice(utakmica(SENIORI))).toEqual({ slug: "seniori", naziv: "Seniori" });
    expect(kategorijaUtakmice(utakmica(JUNIORI))).toEqual({ slug: "juniori", naziv: "Juniori" });
    expect(kategorijaUtakmice(utakmica(MLADI_PIONIRI))).toEqual({ slug: "mladi-pioniri", naziv: "Mlađi pioniri" });
    expect(kategorijaUtakmice(utakmica(LIMACI_17))).toEqual({ slug: "limaci", naziv: "Limači" });
    expect(kategorijaUtakmice(utakmica(SENIORI, { competition: null }))).toBeNull();
  });

  it("kategorije sezone od seniora prema najmlađima, svaka jednom", () => {
    const sezona = [LIMACI_18, KADETI, SENIORI, LIMACI_17, JUNIORI, MLADI_PIONIRI, KADETI].map((n) => utakmica(n));

    expect(kategorijeRasporeda(sezona).map((k) => k.slug)).toEqual([
      "seniori",
      "juniori",
      "kadeti",
      "mladi-pioniri",
      "limaci",
    ]);
  });

  it("slug kategorije nikad ne završava brojem, pa se ne miješa sa slugom utakmice", () => {
    expect(jeKategorija("juniori")).toBe(true);
    expect(jeKategorija("mladi-pioniri")).toBe(true);
    expect(jeKategorija("vrapce-tresnjevka-2026-12-06-114648775")).toBe(false);
    expect(jeKategorija("114648775")).toBe(false);
    expect(jeKategorija("veterani")).toBe(false);
  });
});

/** Srijeda 9. 12. 2026. u 14:00 po zagrebačkom vremenu. */
const SADA = Date.UTC(2026, 11, 9, 13, 0);

function dan(mjesec: number, dan: number, sat = 15): number {
  return Date.UTC(2026, mjesec - 1, dan, sat - 1, 0);
}

describe("rasporedStranice", () => {
  const odigrana = utakmica(SENIORI, { kickoffAtUtcMs: dan(11, 29) });
  const ranijaOdigrana = utakmica(JUNIORI, { kickoffAtUtcMs: dan(10, 4) });
  const odgodenaProsla = utakmica(KADETI, { kickoffAtUtcMs: dan(11, 22), liveStatus: "POSTPONED" });
  const jutrosNeupisana = utakmica(KADETI, { kickoffAtUtcMs: dan(12, 9, 10), liveStatus: null });
  const uzivo = utakmica(JUNIORI, { kickoffAtUtcMs: dan(12, 9, 13), liveStatus: "RUNNING" });
  const seniori = utakmica(SENIORI, { kickoffAtUtcMs: dan(12, 13), liveStatus: null });
  const otkazanaBuduca = utakmica(JUNIORI, { kickoffAtUtcMs: dan(12, 12), liveStatus: "CANCELED" });
  const sijecanj = utakmica(JUNIORI, { kickoffAtUtcMs: Date.UTC(2027, 0, 16, 10), liveStatus: null });
  const bezTermina = utakmica(KADETI, { kickoffAtUtcMs: null, liveStatus: null });
  const sezona = [sijecanj, odigrana, seniori, bezTermina, odgodenaProsla, ranijaOdigrana, uzivo, otkazanaBuduca, jutrosNeupisana];

  it("buduće od današnjeg dana po mjesecima, odigrane i prošle otkazane od najnovije", () => {
    const r = rasporedStranice(sezona, { kategorija: null, nowMs: SADA });

    expect(r.nadolazece.map((g) => [g.naslov, g.utakmice.map((m) => m.id)])).toEqual([
      ["Prosinac 2026", [jutrosNeupisana.id, uzivo.id, otkazanaBuduca.id, seniori.id]],
      ["Siječanj 2027", [sijecanj.id]],
      ["Termin nije objavljen", [bezTermina.id]],
    ]);
    expect(r.odigrane.map((g) => [g.naslov, g.utakmice.map((m) => m.id)])).toEqual([
      ["Studeni 2026", [odigrana.id, odgodenaProsla.id]],
    ]);
    expect(rasporedStranice(sezona, { kategorija: "kadeti", nowMs: SADA }).odigrane.flatMap((g) => g.utakmice.map((m) => m.id))).toEqual([
      odgodenaProsla.id,
    ]);
  });

  it("sljedeća utakmica svake kategorije, bez otkazanih; utakmica u tijeku je sljedeća", () => {
    const r = rasporedStranice(sezona, { kategorija: null, nowMs: SADA });

    expect(r.sljedece.map((m) => m.id)).toEqual([seniori.id, uzivo.id, jutrosNeupisana.id]);
  });

  it("stranica kategorije: samo njezine utakmice i jedna sljedeća", () => {
    const r = rasporedStranice(sezona, { kategorija: "juniori", nowMs: SADA });

    expect(r.sljedece.map((m) => m.id)).toEqual([uzivo.id]);
    expect(r.nadolazece.flatMap((g) => g.utakmice).map((m) => m.id)).toEqual([uzivo.id, otkazanaBuduca.id, sijecanj.id]);
    expect(r.odigrane.flatMap((g) => g.utakmice).map((m) => m.id)).toEqual([ranijaOdigrana.id]);
    expect(r.kategorije.map((k) => k.slug)).toEqual(["seniori", "juniori", "kadeti"]);
  });

  it("sve kategorije: odigrane samo iz tekućeg i prethodnog kalendarskog mjeseca; kategorija ima cijelu sezonu", () => {
    const sve = rasporedStranice(sezona, { kategorija: null, nowMs: SADA });
    const juniori = rasporedStranice(sezona, { kategorija: "juniori", nowMs: SADA });

    expect(sve.odigrane.map((g) => g.naslov)).toEqual(["Studeni 2026"]);
    expect(sve.brojOdigranih).toBe(2);
    expect(sve.skraceneOdigrane).toBe(true);
    expect(juniori.odigrane.map((g) => g.naslov)).toEqual(["Listopad 2026"]);
    expect(juniori.skraceneOdigrane).toBe(false);
  });

  it("sve kategorije: raspored prva dva mjeseca s utakmicama; kategorija ima cijelu sezonu", () => {
    const veljaca = utakmica(SENIORI, { kickoffAtUtcMs: Date.UTC(2027, 1, 20, 14, 0), liveStatus: "SCHEDULED" });
    const sSijecnjom = [...sezona, veljaca];
    const sve = rasporedStranice(sSijecnjom, { kategorija: null, nowMs: SADA });
    const seniori = rasporedStranice(sSijecnjom, { kategorija: "seniori", nowMs: SADA });

    expect(sve.nadolazece.flatMap((g) => g.utakmice).map((m) => m.id)).not.toContain(veljaca.id);
    expect(sve.skraceneNadolazece).toBe(true);
    expect(seniori.nadolazece.flatMap((g) => g.utakmice).map((m) => m.id)).toContain(veljaca.id);
    expect(seniori.skraceneNadolazece).toBe(false);
  });

  it("sve kategorije: zimska stanka ne prazni raspored", () => {
    const ozujak = utakmica(SENIORI, { kickoffAtUtcMs: Date.UTC(2027, 2, 13, 14, 0), liveStatus: "SCHEDULED" });
    const travanj = utakmica(SENIORI, { kickoffAtUtcMs: Date.UTC(2027, 3, 10, 14, 0), liveStatus: "SCHEDULED" });
    const svibanj = utakmica(SENIORI, { kickoffAtUtcMs: Date.UTC(2027, 4, 8, 14, 0), liveStatus: "SCHEDULED" });
    const sve = rasporedStranice([ozujak, travanj, svibanj], { kategorija: null, nowMs: SADA });

    expect(sve.nadolazece.flatMap((g) => g.utakmice).map((m) => m.id)).toEqual([ozujak.id, travanj.id]);
    expect(sve.skraceneNadolazece).toBe(true);
  });

  it("granica mjeseca je po zagrebačkom vremenu, i preko nove godine", () => {
    // 1. 1. 2027. u 00:30 po Zagrebu je još 31. 12. po UTC-u.
    const sijecanj = Date.UTC(2026, 11, 31, 23, 30);
    const r = rasporedStranice([odigrana, ranijaOdigrana], { kategorija: null, nowMs: sijecanj });

    expect(r.odigrane).toEqual([]);
    expect(rasporedStranice([odigrana], { kategorija: null, nowMs: Date.UTC(2026, 11, 31, 22, 30) }).odigrane).toHaveLength(1);
  });

  it("pauza sezone: nema budućih ni sljedeće, odigrane ostaju", () => {
    const r = rasporedStranice([odigrana, ranijaOdigrana], { kategorija: "juniori", nowMs: SADA });

    expect(r.nadolazece).toEqual([]);
    expect(r.sljedece).toEqual([]);
    expect(r.brojOdigranih).toBe(1);
  });

  it("natjecanje bez sezone u nazivu ostaje u rasporedu (sezonu mu je dao popis sezone po idu)", () => {
    const skupina = utakmica("1. liga skupina A", { competition: { id: 115624020, name: "1. liga skupina A" } as Competition });
    const r = rasporedStranice([odigrana, skupina], { kategorija: null, nowMs: SADA });

    expect(r.odigrane.flatMap((g) => g.utakmice.map((m) => m.id))).toContain(skupina.id);
  });

  it("aktivna sezona: nova postaje aktivna čim HNS objavi njezinu prvu utakmicu", () => {
    expect(rasporedStranice([odigrana], { kategorija: null, nowMs: SADA }).sezona).toBe("Sezona 2026./27.");
    expect(
      rasporedStranice([utakmica("Treća NL Centar 25/26"), utakmica(KADETI.replace("26/27", "27/28"), { liveStatus: null })], {
        kategorija: null,
        nowMs: SADA,
      }).sezona,
    ).toBe("Sezona 2027./28.");
    expect(rasporedStranice([], { kategorija: null, nowMs: SADA }).sezona).toBeNull();
  });
});

describe("naslov, opis i JSON-LD", () => {
  it("naslov i opis nose ključni pojam kategorije", () => {
    expect(metaRasporeda(null, "Sezona 2026./27.")).toEqual({
      title: "Utakmice — raspored i rezultati",
      description: "Raspored i rezultati svih kategorija NK Vrapče, od seniora do limača. Sezona 2026./27.",
      canonical: "/utakmice",
    });
    expect(metaRasporeda({ slug: "juniori", naziv: "Juniori" }, null)).toEqual({
      title: "Juniori — raspored i rezultati",
      description: "Raspored i rezultati juniora NK Vrapče: datum, satnica, igralište i ishod svake utakmice.",
      canonical: "/utakmice/juniori",
    });
  });

  it("mrvice do kategorije i popis stranica utakmica koje HNS dopušta", () => {
    const m = utakmica(JUNIORI, { id: 114648775 });
    const skrivena = utakmica(JUNIORI, { id: 5, allowDetail: false });
    const [mrvice, popis] = rasporedJsonLd({
      kategorija: { slug: "juniori", naziv: "Juniori" },
      utakmice: [m, skrivena],
      baseUrl: "https://nk-vrapce.hr/",
    });

    expect(mrvice).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Početna", item: "https://nk-vrapce.hr/" },
        { "@type": "ListItem", position: 2, name: "Utakmice", item: "https://nk-vrapce.hr/utakmice" },
        { "@type": "ListItem", position: 3, name: "Juniori", item: "https://nk-vrapce.hr/utakmice/juniori" },
      ],
    });
    expect(popis).toEqual({
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          url: "https://nk-vrapce.hr/utakmice/vrapce-tresnjevka-2026-12-06-114648775",
        },
      ],
    });
  });

  it("bez kategorije mrvice završavaju na Utakmicama", () => {
    const [mrvice] = rasporedJsonLd({ kategorija: null, utakmice: [], baseUrl: "https://nk-vrapce.hr" });

    expect(mrvice.itemListElement.map((i) => i.name)).toEqual(["Početna", "Utakmice"]);
  });
});

describe("ligaKategorije", () => {
  it("liga kategorije s tablicom, bez kupa; od dviju lige ona s više naših utakmica", () => {
    const liga = { id: 7, name: KADETI } as Competition;
    const druga = { id: 8, name: "2. ZNL KADETI 26/27" } as Competition;
    const kup = { id: 9, name: "KUP ZNS-a KADETI 26/27" } as Competition;
    const sezona = [
      utakmica(KADETI, { competition: liga }),
      utakmica(KADETI, { competition: liga }),
      utakmica(KADETI, { competition: druga }),
      utakmica(KADETI, { competition: kup }),
      utakmica(KADETI, { competition: kup }),
      utakmica(KADETI, { competition: kup }),
      utakmica(SENIORI, { competition: { id: 1, name: SENIORI } as Competition }),
    ] as Match[];

    expect(ligaKategorije(sezona, "kadeti")?.id).toBe(7);
    expect(ligaKategorije(sezona, "seniori")?.id).toBe(1);
  });

  it("natjecanje bez tablice ili kategorija samo s kupom: nema lige", () => {
    const bezTablice = { id: 3, name: JUNIORI, showStandings: false } as Competition;

    expect(ligaKategorije([utakmica(JUNIORI, { competition: bezTablice })] as Match[], "juniori")).toBeNull();
    expect(ligaKategorije([], "juniori")).toBeNull();
  });
});

describe("redci uživo: prozor dok je HTML na CDN-u", () => {
  const sad = Date.UTC(2026, 11, 6, 9, 0);
  const sat = 60 * 60 * 1000;
  const zakazana = (kickoffAtUtcMs: number, polja: Partial<Match> = {}) =>
    utakmica(SENIORI, {
      kickoffAtUtcMs,
      liveStatus: "SCHEDULED",
      score: { home: { current: null }, away: { current: null } },
      ...polja,
    } as Partial<Match>);

  it("utakmica koja počinje dok HTML vrijedi i ona u tijeku dohvaćaju rutu uživo", () => {
    const danas = zakazana(sad + 4 * sat);
    const sutra = zakazana(sad + 24 * sat);
    const uTijeku = zakazana(sad - sat, { liveStatus: "RUNNING" });
    const model = rasporedStranice([danas, sutra, uTijeku], { kategorija: null, nowMs: sad });

    expect([...model.uzivo].sort()).toEqual([danas.id, sutra.id, uTijeku.id].sort());
  });

  it("daleka, odigrana, otkazana i utakmica bez satnice ostaju statične", () => {
    const daleka = zakazana(sad + 3 * 24 * sat);
    const odigrana = utakmica(SENIORI, { kickoffAtUtcMs: sad - sat });
    const otkazana = zakazana(sad + 2 * sat, { liveStatus: "CANCELED" } as Partial<Match>);
    // HNS za utakmicu bez satnice upiše ponoć po zagrebačkom vremenu
    const bezSatnice = zakazana(Date.UTC(2026, 11, 6, 23, 0));
    const model = rasporedStranice([daleka, odigrana, otkazana, bezSatnice], { kategorija: null, nowMs: sad });

    expect(model.uzivo).toEqual([]);
  });
});

describe("ligaTablice (poveznica Tablica u navigaciji)", () => {
  const treca = { id: 1, name: SENIORI } as Competition;
  const kup = { id: 2, name: "KUP ZNS-a - SENIORI 26/27" } as Competition;
  const doigravanje = { id: 3, name: "Doigravanje seniori 26/27" } as Competition;
  // više utakmica u doigravanju nego u Trećoj: bez filtra pobijedilo bi doigravanje
  const sezona = [
    utakmica(SENIORI, { competition: treca }),
    utakmica(SENIORI, { competition: doigravanje }),
    utakmica(SENIORI, { competition: doigravanje }),
    utakmica(SENIORI, { competition: kup }),
  ];

  it("seniorska liga koju imenuje filtar tenanta, bez obzira na veličinu slova", () => {
    expect(ligaTablice(sezona, "treća")?.id).toBe(1);
    expect(ligaTablice(sezona, "Treća")?.id).toBe(1);
  });

  it("bez filtra, ili kad mu ništa ne odgovara, liga seniora s najviše naših utakmica", () => {
    expect(ligaTablice(sezona, null)?.id).toBe(3);
    expect(ligaTablice(sezona, "Druga")?.id).toBe(3);
  });

  it("filtar ne bira kup ni mlađu kategoriju", () => {
    const juniori = { id: 4, name: "TREĆA NL JUNIORI 26/27" } as Competition;

    expect(ligaTablice([utakmica(SENIORI, { competition: kup }), utakmica(JUNIORI, { competition: juniori })], "KUP")).toBeNull();
    expect(ligaTablice([utakmica(JUNIORI, { competition: juniori })], "Treća")).toBeNull();
  });
});
