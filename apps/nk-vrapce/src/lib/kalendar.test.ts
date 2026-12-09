import ICAL from "ical.js";
import { describe, expect, it } from "vitest";
import type { Match } from "@/types/hns";
import { datotekaKalendara, icsKalendara, icsUtakmice, pretplataNaKalendar } from "./kalendar";

function utakmica(polja: Partial<Match> = {}): Match {
  return {
    id: 115979767,
    homeTeam: { name: "NK Trešnjevka" },
    awayTeam: { name: "NK Vrapče" },
    // Subota 13. 3. 2027. u 9:45 po zagrebačkom vremenu (UTC+1).
    kickoffAtUtcMs: Date.UTC(2027, 2, 13, 8, 45),
    liveStatus: null,
    round: "14",
    competition: { name: '1."A" ZNL  KADETI 26/27' },
    facility: {
      name: "Graba",
      address: "Ilica 1",
      place: "Zagreb",
      latitude: 45.8,
      longitude: 15.9,
    },
    score: { home: { current: null }, away: { current: null } },
    ...polja,
  } as Match;
}

const OPCIJE = {
  baseUrl: "https://nk-vrapce.hr/",
  klub: "NK Vrapče",
  sada: Date.UTC(2026, 11, 9, 12, 0),
};

function redovi(ics: string | null): string[] {
  return (ics ?? "").replace(/\r\n /g, "").split("\r\n");
}

describe("icsUtakmice", () => {
  it("jedan događaj sa stabilnim UID-om po HNS id-ju, početkom u UTC-u i trajanjem utakmice", () => {
    const r = redovi(icsUtakmice(utakmica(), OPCIJE));

    expect(r).toContain("UID:utakmica-115979767@nk-vrapce.hr");
    expect(r).toContain("DTSTART:20270313T084500Z");
    expect(r).toContain("DTEND:20270313T103000Z");
    expect(r).toContain("SUMMARY:Trešnjevka - Vrapče (Kadeti)");
    expect(r).toContain("LOCATION:Graba\\, Ilica 1\\, Zagreb");
    expect(r).toContain("GEO:45.8;15.9");
    expect(r).toContain(
      "URL:https://nk-vrapce.hr/utakmice/tresnjevka-vrapce-2027-03-13-115979767",
    );
  });

  it("pomaknuta utakmica zadržava isti UID", () => {
    const pomaknuta = utakmica({ kickoffAtUtcMs: Date.UTC(2027, 2, 20, 9, 0) });

    expect(redovi(icsUtakmice(pomaknuta, OPCIJE))).toContain(
      "UID:utakmica-115979767@nk-vrapce.hr",
    );
  });

  it("bez satnice je cjelodnevni događaj na zagrebački dan", () => {
    const r = redovi(
      icsUtakmice(
        utakmica({ kickoffAtUtcMs: Date.UTC(2027, 2, 12, 23, 0) }),
        OPCIJE,
      ),
    );

    expect(r).toContain("DTSTART;VALUE=DATE:20270313");
    expect(r).toContain("DTEND;VALUE=DATE:20270314");
  });

  it("otkazana utakmica ima status CANCELLED", () => {
    expect(
      redovi(icsUtakmice(utakmica({ liveStatus: "CANCELED" }), OPCIJE)),
    ).toContain("STATUS:CANCELLED");
  });

  it("CRLF i redovi do 75 okteta", () => {
    const ics =
      icsUtakmice(
        utakmica({ facility: { name: "Š".repeat(60) } as Match["facility"] }),
        OPCIJE,
      ) ?? "";

    expect(ics.endsWith("\r\n")).toBe(true);
    for (const r of ics.split("\r\n"))
      expect(new TextEncoder().encode(r).length).toBeLessThanOrEqual(75);
  });

  it("bez termina nema kalendara", () => {
    expect(icsUtakmice(utakmica({ kickoffAtUtcMs: null }), OPCIJE)).toBeNull();
  });
});

describe("icsKalendara", () => {
  const FEED = { ...OPCIJE, naziv: "NK Vrapče — Kadeti" };

  it("feed s više utakmica parser čita kao kalendar s naslovom i po jednim događajem za svaku", () => {
    const ics = icsKalendara(
      [
        utakmica(),
        utakmica({ id: 115979768, kickoffAtUtcMs: Date.UTC(2027, 2, 20, 9, 0) }),
      ],
      FEED,
    );
    const kalendar = new ICAL.Component(ICAL.parse(ics));
    const dogadaji = kalendar.getAllSubcomponents("vevent").map((v) => new ICAL.Event(v));

    expect(kalendar.getFirstPropertyValue("x-wr-calname")).toBe("NK Vrapče — Kadeti");
    expect(dogadaji.map((d) => d.uid)).toEqual([
      "utakmica-115979767@nk-vrapce.hr",
      "utakmica-115979768@nk-vrapce.hr",
    ]);
    expect(dogadaji[0].summary).toBe("Trešnjevka - Vrapče (Kadeti)");
    expect(dogadaji[0].location).toBe("Graba, Ilica 1, Zagreb");
    expect(dogadaji[1].startDate.toJSDate().getTime()).toBe(Date.UTC(2027, 2, 20, 9, 0));
  });

  it("pomaknuta utakmica u kasnijem feedu ima isti UID i veći SEQUENCE", () => {
    const prije = new ICAL.Component(ICAL.parse(icsKalendara([utakmica()], FEED)));
    const poslije = new ICAL.Component(
      ICAL.parse(
        icsKalendara([utakmica({ kickoffAtUtcMs: Date.UTC(2027, 2, 20, 9, 0) })], {
          ...FEED,
          sada: FEED.sada + 6 * 3600 * 1000,
        }),
      ),
    );
    const [a, b] = [prije, poslije].map((k) => new ICAL.Event(k.getFirstSubcomponent("vevent")!));

    expect(b.uid).toBe(a.uid);
    expect(b.sequence).toBeGreaterThan(a.sequence);
  });

  it("kalendar traži osvježavanje i nosi zagrebačku zonu kao naputak", () => {
    const r = redovi(icsKalendara([utakmica()], FEED));

    expect(r).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT6H");
    expect(r).toContain("X-PUBLISHED-TTL:PT6H");
    expect(r).toContain("NAME:NK Vrapče — Kadeti");
    expect(r).toContain("X-WR-TIMEZONE:Europe/Zagreb");
  });

  it("utakmice bez termina ili id-ja nisu u feedu, otkazana je CANCELLED", () => {
    const kalendar = new ICAL.Component(
      ICAL.parse(
        icsKalendara(
          [
            utakmica({ kickoffAtUtcMs: null }),
            utakmica({ id: null }),
            utakmica({ id: 1, liveStatus: "CANCELED" }),
          ],
          FEED,
        ),
      ),
    );
    const dogadaji = kalendar.getAllSubcomponents("vevent");

    expect(dogadaji).toHaveLength(1);
    expect(dogadaji[0].getFirstPropertyValue("status")).toBe("CANCELLED");
  });

  it("zarez, točka-zarez, kosa crta i novi red preživljavaju escape i lomljenje dugih redova", () => {
    const ime = `Igralište \\ Sjever; teren 2, umjetna trava\nulaz s istoka — ${"Š".repeat(40)}`;
    const ics = icsKalendara([utakmica({ facility: { name: ime } as Match["facility"] })], FEED);

    for (const r of ics.split("\r\n")) expect(new TextEncoder().encode(r).length).toBeLessThanOrEqual(75);
    const v = new ICAL.Component(ICAL.parse(ics)).getFirstSubcomponent("vevent")!;

    expect(v.getFirstPropertyValue("location")).toBe(ime);
  });
});

describe("datotekaKalendara", () => {
  it("vrapce.ics je feed svih kategorija, <kategorija>.ics feed jedne", () => {
    expect(datotekaKalendara("vrapce.ics")).toEqual({ kategorija: null });
    expect(datotekaKalendara("mladi-pioniri.ics")).toEqual({
      kategorija: { slug: "mladi-pioniri", naziv: "Mlađi pioniri" },
    });
  });

  it("nepoznata kategorija ili datoteka bez nastavka nije feed", () => {
    expect(datotekaKalendara("veterani.ics")).toBeNull();
    expect(datotekaKalendara("kadeti")).toBeNull();
  });
});

describe("pretplataNaKalendar", () => {
  it("webcal, Google kalendar i https poveznica na feed kategorije", () => {
    expect(pretplataNaKalendar({ slug: "kadeti", naziv: "Kadeti" }, "https://nk-vrapce.hr/")).toEqual({
      https: "https://nk-vrapce.hr/kalendar/kadeti.ics",
      webcal: "webcal://nk-vrapce.hr/kalendar/kadeti.ics",
      google: "https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fnk-vrapce.hr%2Fkalendar%2Fkadeti.ics",
    });
  });

  it("bez kategorije vodi na feed svih kategorija", () => {
    expect(pretplataNaKalendar(null, "https://nk-vrapce.hr").https).toBe("https://nk-vrapce.hr/kalendar/vrapce.ics");
  });
});
