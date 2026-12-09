import { describe, expect, it } from "vitest";
import type { Match } from "@/types/hns";
import { icsUtakmice } from "./kalendar";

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
