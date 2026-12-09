import { describe, expect, it } from "vitest";
import { adaptLineups, adaptMatch } from "@/lib/hns/adapters";
import type { HnsMatch, Match, MatchEvent } from "@/types/hns";
import uzorakH2h from "./uzorci/h2h-kadeti-114974381.json";
import uzorakPostava from "./uzorci/lineups-114648690.json";
import {
  medusobniIsteKategorije,
  redoviFormacije,
  breadcrumbJsonLd,
  indeksiratiUtakmicu,
  naslovUtakmice,
  odlukaSlugaUtakmice,
  opisUtakmice,
  putanjaUtakmice,
  slugUtakmice,
  sportsEventJsonLd,
  natpisStanja,
  stanjeUtakmice,
  stavkeTijeka,
  susjedneUtakmice,
  spojiTabove,
  stavkeTijekaZaPrikaz,
  tabNakonOsvjezenja,
  taboviUtakmice,
  tijekPoFazama,
  uzivoUtakmica,
} from "./utakmica";

function utakmica(polja: Partial<Match> = {}): Match {
  return {
    id: 114648775,
    homeTeam: { name: "NK Vrapče" },
    awayTeam: { name: "NK Trešnjevka" },
    // Nedjelja 6. 12. 2026. u 11:00 po zagrebačkom vremenu.
    kickoffAtUtcMs: Date.UTC(2026, 11, 6, 10, 0),
    liveStatus: "PLAYED",
    competition: { name: "Treća NL Centar 26/27" },
    score: { home: { current: 2, half: 1 }, away: { current: 1, half: 0 } },
    ...polja,
  } as Match;
}

describe("slugUtakmice", () => {
  it("domaćin-gost-datum-id, kratka imena bez dijakritika", () => {
    expect(slugUtakmice(utakmica())).toBe("vrapce-tresnjevka-2026-12-06-114648775");
    expect(putanjaUtakmice(utakmica())).toBe("/utakmice/vrapce-tresnjevka-2026-12-06-114648775");
  });

  it("datum je zagrebački: ponoćni početak ostaje na svom danu", () => {
    const ponoc = utakmica({ kickoffAtUtcMs: Date.UTC(2026, 11, 5, 23, 0) });

    expect(slugUtakmice(ponoc)).toBe("vrapce-tresnjevka-2026-12-06-114648775");
  });

  it("đ, ž, ć i oznaka mjesta", () => {
    const m = utakmica({
      homeTeam: { name: "NK Đakovo Croatia" } as Match["homeTeam"],
      awayTeam: { name: "NK Lokomotiva (Z)" } as Match["awayTeam"],
    });

    expect(slugUtakmice(m)).toBe("dakovo-croatia-lokomotiva-2026-12-06-114648775");
  });

  it("bez satnice i bez momčadi", () => {
    const m = utakmica({ homeTeam: null, awayTeam: null, kickoffAtUtcMs: null });

    expect(slugUtakmice(m)).toBe("domacin-gost-114648775");
  });
});

describe("odlukaSlugaUtakmice", () => {
  const KANONSKI = "vrapce-tresnjevka-2026-12-06-114648775";

  it("kanonski slug se prikazuje", () => {
    expect(odlukaSlugaUtakmice(KANONSKI, utakmica())).toEqual({ vrsta: "prikazi" });
  });

  it("goli id s početne i zastarjeli slug idu na kanonski (308)", () => {
    const preusmjeri = { vrsta: "preusmjeri", putanja: `/utakmice/${KANONSKI}` };

    expect(odlukaSlugaUtakmice("114648775", utakmica())).toEqual(preusmjeri);
    expect(odlukaSlugaUtakmice("vrapce-stari-naziv-2026-12-05-114648775", utakmica())).toEqual(preusmjeri);
  });

  it("nepostojeća utakmica, ili ona koju HNS ne dopušta, je 404", () => {
    expect(odlukaSlugaUtakmice(KANONSKI, null)).toEqual({ vrsta: "nema" });
    expect(odlukaSlugaUtakmice(KANONSKI, utakmica({ allowDetail: false }))).toEqual({ vrsta: "nema" });
  });
});

describe("stanjeUtakmice", () => {
  it("iz HNS statusa", () => {
    expect(stanjeUtakmice(utakmica({ liveStatus: "SCHEDULED" }))).toBe("najava");
    expect(stanjeUtakmice(utakmica({ liveStatus: "RUNNING" }))).toBe("uzivo");
    expect(stanjeUtakmice(utakmica({ liveStatus: "PLAYED" }))).toBe("pregled");
    expect(stanjeUtakmice(utakmica({ liveStatus: "CANCELED" }))).toBe("otkazana");
    expect(stanjeUtakmice(utakmica({ liveStatus: "POSTPONED" }))).toBe("otkazana");
  });

  it("utakmica koju HNS ne prati je najava", () => {
    expect(stanjeUtakmice(utakmica({ liveStatus: null }))).toBe("najava");
  });
});

describe("susjedneUtakmice", () => {
  const dan = (d: number) => Date.UTC(2026, 10, d, 13, 0);
  const seniori = (id: number, d: number, natjecanje = "Treća NL Centar 26/27") =>
    utakmica({ id, kickoffAtUtcMs: dan(d), competition: { name: natjecanje } as Match["competition"] });
  const kadeti = (id: number, d: number) => seniori(id, d, '1."A" ZNL  KADETI 26/27');

  it("prethodna i sljedeća iste kategorije, i kroz kup", () => {
    const kup = seniori(4, 18, "KUP ZNS-a - SENIORI 26/27");
    const sezona = [seniori(5, 28), kadeti(2, 15), seniori(1, 14), kadeti(6, 20), kup, seniori(3, 21)];

    const { prethodna, sljedeca } = susjedneUtakmice(sezona, seniori(3, 21));

    expect(prethodna?.id).toBe(4);
    expect(sljedeca?.id).toBe(5);
  });

  it("prva i zadnja utakmica kategorije", () => {
    const sezona = [seniori(1, 14), seniori(2, 21), kadeti(3, 7)];

    expect(susjedneUtakmice(sezona, seniori(1, 14))).toMatchObject({ prethodna: null, sljedeca: { id: 2 } });
    expect(susjedneUtakmice(sezona, seniori(2, 21))).toMatchObject({ prethodna: { id: 1 }, sljedeca: null });
  });

  it("utakmica koje nema u popisu sezone nema susjeda", () => {
    expect(susjedneUtakmice([seniori(1, 14)], seniori(9, 21))).toEqual({ prethodna: null, sljedeca: null });
  });
});

describe("JSON-LD utakmice", () => {
  const BASE = "https://nk-vrapce.hr";
  const STADION = {
    name: "Igralište Vrapče",
    address: "Aleja Bologne 2",
    place: "Zagreb",
  } as Match["facility"];

  it("odigrana: SportsEvent s domaćinom, gostom, lokacijom, vremenom, statusom i rezultatom", () => {
    const m = utakmica({
      facility: STADION,
      homeTeam: { name: "NK Vrapče", picture: "abc" } as Match["homeTeam"],
    });

    expect(sportsEventJsonLd(m, { baseUrl: BASE, klub: "NK Vrapče" })).toEqual({
      "@context": "https://schema.org",
      "@type": "SportsEvent",
      name: "NK Vrapče - NK Trešnjevka",
      url: "https://nk-vrapce.hr/utakmice/vrapce-tresnjevka-2026-12-06-114648775",
      sport: "Football",
      description: "Treća NL Centar, 6. 12. 2026.",
      startDate: "2026-12-06T10:00:00.000Z",
      endDate: "2026-12-06T11:45:00.000Z",
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      image: ["https://nk-vrapce.hr/api/images/abc"],
      location: {
        "@type": "Place",
        name: "Igralište Vrapče",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Aleja Bologne 2",
          addressLocality: "Zagreb",
          addressCountry: "HR",
        },
      },
      homeTeam: { "@type": "SportsTeam", name: "NK Vrapče" },
      awayTeam: { "@type": "SportsTeam", name: "NK Trešnjevka" },
      performer: [
        { "@type": "SportsTeam", name: "NK Vrapče" },
        { "@type": "SportsTeam", name: "NK Trešnjevka" },
      ],
      organizer: { "@type": "SportsOrganization", name: "NK Vrapče", url: BASE },
      superEvent: { "@type": "SportsEvent", name: "Treća NL Centar" },
      homeScore: { "@type": "QuantitativeValue", value: 2 },
      awayScore: { "@type": "QuantitativeValue", value: 1 },
    });
  });

  it("najava nema rezultata; otkazana i odgođena nose svoj status", () => {
    const najava = sportsEventJsonLd(
      utakmica({
        liveStatus: "SCHEDULED",
        score: { home: { current: null }, away: { current: null } } as Match["score"],
      }),
      { baseUrl: BASE, klub: "NK Vrapče" },
    );

    expect(najava).not.toHaveProperty("homeScore");
    expect(najava).not.toHaveProperty("location");
    expect(
      sportsEventJsonLd(utakmica({ liveStatus: "CANCELED" }), { baseUrl: BASE, klub: "NK Vrapče" })?.eventStatus,
    ).toBe("https://schema.org/EventCancelled");
    expect(
      sportsEventJsonLd(utakmica({ liveStatus: "POSTPONED" }), { baseUrl: BASE, klub: "NK Vrapče" })?.eventStatus,
    ).toBe("https://schema.org/EventPostponed");
  });

  it("bez termina nema SportsEventa", () => {
    expect(sportsEventJsonLd(utakmica({ kickoffAtUtcMs: null }), { baseUrl: BASE, klub: "NK Vrapče" })).toBeNull();
  });

  it("bez satnice (HNS piše ponoć) početak je samo zagrebački datum, bez kraja", () => {
    // 13. 3. 2027. u 00:00 po zagrebačkom vremenu je 12. 3. u 23:00 UTC.
    const m = utakmica({ liveStatus: "SCHEDULED", kickoffAtUtcMs: Date.UTC(2027, 2, 12, 23, 0) });
    const jsonLd = sportsEventJsonLd(m, { baseUrl: BASE, klub: "NK Vrapče" });

    expect(jsonLd?.startDate).toBe("2027-03-13");
    expect(jsonLd).not.toHaveProperty("endDate");
  });

  it("naziv natjecanja je očišćen u opisu i superEventu, i za mlađe kategorije", () => {
    const m = utakmica({ competition: { id: 1, name: '1."A" ZNL  KADETI 26/27' } as Match["competition"] });
    const jsonLd = sportsEventJsonLd(m, { baseUrl: BASE, klub: "NK Vrapče" });

    expect(jsonLd?.superEvent).toEqual({ "@type": "SportsEvent", name: "1. A ZNL, Kadeti" });
    expect(jsonLd?.description).toBe("1. A ZNL, Kadeti, 6. 12. 2026.");
  });

  it("HNS adresa igrališta: ulica, poštanski broj i mjesto u svojim poljima", () => {
    const m = utakmica({
      facility: { name: "Rakitje", address: "RAKITJE 10437 BESTOVJE,  Rakitje, Hrvatska", place: "Rakitje" } as Match["facility"],
    });

    expect(sportsEventJsonLd(m, { baseUrl: BASE, klub: "NK Vrapče" })?.location?.address).toEqual({
      "@type": "PostalAddress",
      streetAddress: "RAKITJE",
      postalCode: "10437",
      addressLocality: "Rakitje",
      addressCountry: "HR",
    });

    const bezUlice = utakmica({
      facility: { name: "Vrapče", address: ",  Zagreb, Hrvatska", place: "Zagreb" } as Match["facility"],
    });

    expect(sportsEventJsonLd(bezUlice, { baseUrl: BASE, klub: "NK Vrapče" })?.location?.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Zagreb",
      addressCountry: "HR",
    });
  });

  it("BreadcrumbList s kategorijom: Početna, Utakmice, Seniori, utakmica", () => {
    expect(
      breadcrumbJsonLd(utakmica(), BASE, { naziv: "Seniori", putanja: "/utakmice/seniori" }).itemListElement.map((s) => s.item),
    ).toEqual([
      "https://nk-vrapce.hr/",
      "https://nk-vrapce.hr/utakmice",
      "https://nk-vrapce.hr/utakmice/seniori",
      "https://nk-vrapce.hr/utakmice/vrapce-tresnjevka-2026-12-06-114648775",
    ]);
  });

  it("BreadcrumbList: Početna, Utakmice, utakmica", () => {
    expect(breadcrumbJsonLd(utakmica(), BASE)).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Početna", item: "https://nk-vrapce.hr/" },
        { "@type": "ListItem", position: 2, name: "Utakmice", item: "https://nk-vrapce.hr/utakmice" },
        {
          "@type": "ListItem",
          position: 3,
          name: "NK Vrapče - NK Trešnjevka",
          item: "https://nk-vrapce.hr/utakmice/vrapce-tresnjevka-2026-12-06-114648775",
        },
      ],
    });
  });
});

describe("naslov i opis utakmice", () => {
  it("seniori: rezultat i datum", () => {
    expect(naslovUtakmice(utakmica())).toBe("Vrapče 2:1 Trešnjevka, 6. 12. 2026.");
  });

  it("isti par istog dana u četiri kategorije ima četiri naslova", () => {
    const najava = (name: string) =>
      naslovUtakmice(
        utakmica({
          liveStatus: "SCHEDULED",
          kickoffAtUtcMs: Date.UTC(2027, 2, 12, 23, 0),
          competition: { name } as Match["competition"],
          awayTeam: { name: "NK Hrvatski dragovoljac" } as Match["awayTeam"],
        }),
      );

    const naslovi = [
      najava("Treća NL Centar 26/27"),
      najava("PRVA NL CENTAR KADETI 26./27."),
      najava('1."A" ZNL  PIONIRI 26/27'),
      najava('2."B1" ZNL  LIMAČI 26/27 - 2016'),
    ];

    expect(naslovi).toEqual([
      "Vrapče - Hrvatski dragovoljac, 13. 3. 2027.",
      "Vrapče - Hrvatski dragovoljac, kadeti, 13. 3. 2027.",
      "Vrapče - Hrvatski dragovoljac, pioniri, 13. 3. 2027.",
      "Vrapče - Hrvatski dragovoljac, limači 2016., 13. 3. 2027.",
    ]);
  });

  it("opis s očišćenim nazivom natjecanja", () => {
    const m = utakmica({
      competition: { name: "PRVA NL CENTAR JUNIORI 26./27." } as Match["competition"],
      facility: { name: "Igralište Vrapče" } as Match["facility"],
    });

    expect(opisUtakmice(m)).toBe("Prva NL Centar, Juniori, 6. 12. 2026., Igralište Vrapče");
  });
});

describe("indeksiratiUtakmicu", () => {
  it("indeksira se utakmica natjecanja aktivne sezone, po idu natjecanja", () => {
    const sezona = new Set([114608014, 115624020]);

    expect(indeksiratiUtakmicu(utakmica({ competition: { id: 114608014, name: "x" } as Match["competition"] }), sezona)).toBe(true);
    expect(indeksiratiUtakmicu(utakmica({ competition: { id: 115624020, name: "1. liga skupina A" } as Match["competition"] }), sezona)).toBe(true);
    expect(indeksiratiUtakmicu(utakmica({ competition: { id: 66, name: "Treća NL 22/23" } as Match["competition"] }), sezona)).toBe(false);
    expect(indeksiratiUtakmicu(utakmica({ competition: null }), sezona)).toBe(false);
  });
});

describe("tijekPoFazama", () => {
  const faza = (id: number, name: string) => ({ id, name, code: null });
  const PRVO = faza(1, "1. poluvrijeme");
  const DRUGO = faza(2, "2. poluvrijeme");
  const dogadaj = (id: number, minute: number, phase: MatchEvent["phase"]) =>
    ({ id, minute, phase, orderNumber: id }) as MatchEvent;

  it("kronološki, s odvojnikom za svaku fazu", () => {
    const tijek = tijekPoFazama([dogadaj(3, 70, DRUGO), dogadaj(1, 12, PRVO), dogadaj(2, 44, PRVO)]);

    expect(tijek.map((f) => [f.faza, f.dogadaji.map((d) => d.id)])).toEqual([
      ["1. poluvrijeme", [1, 2]],
      ["2. poluvrijeme", [3]],
    ]);
  });

  it("sudačka nadoknada dolazi nakon redovne minute", () => {
    const nadoknada = { ...dogadaj(1, 90, DRUGO), stoppageTime: 1 };
    const tijek = tijekPoFazama([nadoknada, dogadaj(2, 90, DRUGO), dogadaj(3, 86, DRUGO)]);

    expect(tijek[0]?.dogadaji.map((d) => d.id)).toEqual([3, 2, 1]);
  });

  it("događaji bez faze idu pod zajednički naslov; bez događaja nema faza", () => {
    expect(tijekPoFazama([dogadaj(1, 5, null)]).map((f) => f.faza)).toEqual([null]);
    expect(tijekPoFazama([])).toEqual([]);
  });
});

describe("taboviUtakmice", () => {
  const SVE = { imaPostave: true, imaTablicu: true };
  const NISTA = { imaPostave: false, imaTablicu: false };

  it("odigrana utakmica: Tijek · Postave · Tablica, otvara Tijek", () => {
    expect(taboviUtakmice({ stanje: "pregled", ...SVE })).toEqual({
      tabovi: ["tijek", "postave", "tablica"],
      zadani: "tijek",
      traka: true,
    });
  });

  it("odigrana bez postava i tablice: samo Tijek (sa zapisnikom), bez trake", () => {
    expect(taboviUtakmice({ stanje: "pregled", ...NISTA })).toEqual({
      tabovi: ["tijek"],
      zadani: "tijek",
      traka: false,
    });
  });

  it("najava otvara Najavu, s tablicom", () => {
    expect(taboviUtakmice({ stanje: "najava", ...NISTA, imaTablicu: true })).toEqual({
      tabovi: ["najava", "tablica"],
      zadani: "najava",
      traka: true,
    });
  });

  it("najava s objavljenim postavama: Najava · Postave · Tablica", () => {
    expect(taboviUtakmice({ stanje: "najava", ...SVE }).tabovi).toEqual(["najava", "postave", "tablica"]);
  });

  it("uživo otvara Tijek i prije prvog događaja", () => {
    expect(taboviUtakmice({ stanje: "uzivo", ...NISTA })).toEqual({
      tabovi: ["tijek"],
      zadani: "tijek",
      traka: false,
    });
  });

  it("otkazana utakmica: Najava s oznakom otkazivanja", () => {
    expect(taboviUtakmice({ stanje: "otkazana", ...NISTA })).toEqual({
      tabovi: ["najava"],
      zadani: "najava",
      traka: false,
    });
  });
});

describe("stavkeTijeka", () => {
  const PRVO = { id: 1, name: "1. poluvrijeme", code: "FIRST_HALF" };
  const DRUGO = { id: 2, name: "2. poluvrijeme", code: "SECOND_HALF" };
  let n = 0;
  const d = (
    minute: number,
    phase: MatchEvent["phase"],
    kind: MatchEvent["kind"],
    side: MatchEvent["side"],
    code = kind === "goal" ? "GOAL" : kind.toUpperCase(),
  ) =>
    ({
      id: ++n,
      minute,
      phase,
      kind,
      side,
      orderNumber: n,
      type: { id: null, name: kind === "goal" ? "Pogodak" : "Događaj", code },
      player: { name: `Igrač ${n}` },
    }) as MatchEvent;
  const sazetak = (stavke: ReturnType<typeof stavkeTijeka>) =>
    stavke.map((s) =>
      s.vrsta === "granica" ? `${s.naziv} ${s.rezultat?.join(":") ?? "-"}` : (s.rezultat?.join(":") ?? s.dogadaj.kind),
    );
  const rezultat = (home: [number, number | null], away: [number, number | null]) =>
    ({
      home: { current: home[0], half: home[1] },
      away: { current: away[0], half: away[1] },
    }) as Match["score"];

  it("međurezultat uz gol, poluvrijeme između faza i kraj na dnu", () => {
    const stavke = stavkeTijeka(
      [
        d(70, DRUGO, "goal", "away"),
        d(12, PRVO, "goal", "home"),
        d(30, PRVO, "yellow", "away"),
        d(80, DRUGO, "goal", "home"),
      ],
      utakmica({ score: rezultat([2, 1], [1, 0]) }),
    );

    expect(sazetak(stavke)).toEqual(["1:0", "yellow", "Poluvrijeme 1:0", "1:1", "2:1", "Kraj 2:1"]);
  });

  it("bez događaja u prvom poluvremenu tijek počinje poluvremenom", () => {
    const m = utakmica({ score: rezultat([0, 0], [1, 0]) });

    expect(sazetak(stavkeTijeka([d(51, DRUGO, "goal", "away")], m))).toEqual(["Poluvrijeme 0:0", "0:1", "Kraj 0:1"]);
  });

  it("autogol se piše protivniku", () => {
    const m = utakmica({ score: rezultat([0, null], [1, null]) });

    expect(sazetak(stavkeTijeka([d(5, PRVO, "own-goal", "home", "OWN_GOAL")], m))).toEqual(["0:1", "Kraj 0:1"]);
  });

  it("kad golovi iz događaja ne daju službeni rezultat, međurezultata nema", () => {
    const m = utakmica({ score: rezultat([3, null], [0, null]) });

    expect(sazetak(stavkeTijeka([d(5, PRVO, "goal", "home")], m))).toEqual(["goal", "Kraj 3:0"]);
  });

  it("okvir faze (START, END) se ne prikazuje", () => {
    const pocetak = {
      ...d(1, PRVO, "other", null, "START"),
      player: null,
      type: { id: null, name: "", code: "START" },
    };

    expect(stavkeTijeka([pocetak], utakmica({ liveStatus: "RUNNING" }))).toEqual([]);
  });
});

describe("natpisStanja", () => {
  it("najava, uživo s minutom, kraj i otkazano", () => {
    expect(natpisStanja(utakmica({ liveStatus: null }))).toBe("Najava");
    expect(natpisStanja(utakmica({ liveStatus: "RUNNING", currentMinute: "67'" }))).toBe("Uživo 67'");
    expect(natpisStanja(utakmica())).toBe("Kraj");
    expect(natpisStanja(utakmica({ liveStatus: "POSTPONED" }))).toBe("Odgođeno");
  });
});

describe("medusobniIsteKategorije (HNS H2H uzorak, kadeti protiv Španskog)", () => {
  const VRAPCE = 592;
  const susreti = (uzorakH2h.result as unknown as HnsMatch[]).map(adaptMatch);
  const kadeti = susreti.find((u) => u.id === 114974381)!;

  it("zadržava samo kadetske susrete, bez same utakmice, najnovije prve", () => {
    const h2h = medusobniIsteKategorije(susreti, kadeti, VRAPCE);

    expect(h2h.matches.map((u) => u.id)).toEqual([101043779, 101043659, 89252386, 89252266]);
  });

  it("zbroj računa iz filtriranog popisa, iz našeg kuta", () => {
    const h2h = medusobniIsteKategorije(susreti, kadeti, VRAPCE);

    expect(h2h.summary).toEqual({ played: 4, wins: 2, draws: 0, losses: 2, goalsFor: 8, goalsAgainst: 7 });
    expect(h2h.matches.map((u) => u.teamResult)).toEqual(["W", "L", "W", "L"]);
  });

  it("seniorska utakmica vidi samo seniorski susret", () => {
    const seniori = { ...kadeti, id: 1, competition: { ...kadeti.competition!, name: "Treća NL Centar 26/27" } };

    expect(medusobniIsteKategorije(susreti, seniori, VRAPCE).matches.map((u) => u.id)).toEqual([100583186]);
  });

  it("bez susreta iste kategorije daje prazan zbroj", () => {
    const limaci = {
      ...kadeti,
      id: 2,
      competition: { ...kadeti.competition!, name: '2."B2" ZNL LIMAČI 26/27 - 2017' },
    };
    const h2h = medusobniIsteKategorije(susreti, limaci, VRAPCE);

    expect(h2h.matches).toEqual([]);
    expect(h2h.summary.played).toBe(0);
  });
});

describe("redoviFormacije (HNS postave 114648690)", () => {
  const postave = adaptLineups(uzorakPostava.result as unknown as Parameters<typeof adaptLineups>[0])!;
  const brojevi = (redovi: ReturnType<typeof redoviFormacije>) => redovi?.map((r) => r.map((p) => p.shirtNumber));

  it("slaže 4-2-3-1 od vratara do napadača, s lijeva na desno", () => {
    expect(brojevi(redoviFormacije(postave.home))).toEqual([[1], [20, 7, 23, 14], [5, 8], [11, 19, 15], [24]]);
  });

  it("bez formacije ili s nepotpunim pozicijama nema terena", () => {
    expect(redoviFormacije(postave.away)).toBeNull();
    expect(redoviFormacije({ ...postave.home!, formation: null })).toBeNull();
    expect(
      redoviFormacije({
        ...postave.home!,
        players: postave.home!.players.map((p) => (p.formationPositionId === 8 ? { ...p, formationPositionId: null } : p)),
      }),
    ).toBeNull();
  });
});

describe("uzivoUtakmica", () => {
  it("rezultat, status i minuta dolaze iz LiveMatcha, ostalo ostaje sa servera", () => {
    const m = utakmica({ liveStatus: null, score: { home: { current: null }, away: { current: null } } as Match["score"] });
    const sad = uzivoUtakmica(m, {
      matchId: 114648775,
      score: { home: { current: 1, half: 1 }, away: { current: 0, half: 0 } } as Match["score"],
      liveStatus: "RUNNING",
      minute: 52,
      currentMinute: "52'",
      events: [],
      lineups: null,
    });

    expect(stanjeUtakmice(sad)).toBe("uzivo");
    expect(natpisStanja(sad)).toBe("Uživo 52'");
    expect(sad.score.home.current).toBe(1);
    expect(sad.homeTeam?.name).toBe("NK Vrapče");
    expect(sad.competition?.name).toBe("Treća NL Centar 26/27");
  });
});

describe("stavkeTijekaZaPrikaz", () => {
  const PRVO = { id: 1, name: "1. poluvrijeme", code: "FIRST_HALF" };
  const DRUGO = { id: 2, name: "2. poluvrijeme", code: "SECOND_HALF" };
  const gol = (id: number, minute: number, phase: MatchEvent["phase"], side: MatchEvent["side"]) =>
    ({
      id,
      minute,
      phase,
      kind: "goal",
      side,
      orderNumber: id,
      type: { id: null, name: "Pogodak", code: "GOAL" },
      player: { name: `Igrač ${id}` },
    }) as MatchEvent;
  const dogadaji = [gol(1, 12, PRVO, "home"), gol(2, 60, DRUGO, "away")];
  const sazetak = (stavke: ReturnType<typeof stavkeTijekaZaPrikaz>) =>
    stavke.map((s) => (s.vrsta === "granica" ? s.naziv : `${s.dogadaj.minute}'`));

  it("uživo je najnoviji događaj na vrhu, a poluvrijeme ostaje između svojih golova", () => {
    const m = utakmica({
      liveStatus: "RUNNING",
      score: { home: { current: 1, half: 1 }, away: { current: 1, half: 0 } } as Match["score"],
    });

    expect(sazetak(stavkeTijekaZaPrikaz(dogadaji, m))).toEqual(["60'", "Poluvrijeme", "12'"]);
  });

  it("odigrana utakmica čita se kronološki, s krajem na dnu", () => {
    const m = utakmica({
      score: { home: { current: 1, half: 1 }, away: { current: 1, half: 0 } } as Match["score"],
    });

    expect(sazetak(stavkeTijekaZaPrikaz(dogadaji, m))).toEqual(["12'", "Poluvrijeme", "60'", "Kraj"]);
  });
});

describe("spojiTabove", () => {
  it("utakmica počne dok je stranica otvorena: Tijek se doda, Najava ostaje", () => {
    const prije = taboviUtakmice({ stanje: "najava", imaPostave: false, imaTablicu: true });
    const sad = taboviUtakmice({ stanje: "uzivo", imaPostave: true, imaTablicu: true });

    expect(spojiTabove(prije, sad)).toEqual({
      tabovi: ["najava", "tijek", "postave", "tablica"],
      zadani: "tijek",
      traka: true,
    });
  });

  it("bez promjene ostaje isto", () => {
    const t = taboviUtakmice({ stanje: "uzivo", imaPostave: false, imaTablicu: false });

    expect(spojiTabove(t, t)).toEqual(t);
  });
});

describe("tabNakonOsvjezenja", () => {
  it("prvi odgovor nakon učitavanja prebaci na novi zadani tab (HTML iz keša prethodi početku)", () => {
    expect(tabNakonOsvjezenja({ tab: "najava", zadani: "tijek", izabran: false, prviOdgovor: true })).toBe("tijek");
  });

  it("tab koji je navijač izabrao ostaje", () => {
    expect(tabNakonOsvjezenja({ tab: "najava", zadani: "tijek", izabran: true, prviOdgovor: true })).toBe("najava");
  });

  it("kasniji prijelaz stanja ne mijenja tab", () => {
    expect(tabNakonOsvjezenja({ tab: "najava", zadani: "tijek", izabran: false, prviOdgovor: false })).toBe("najava");
  });
});
