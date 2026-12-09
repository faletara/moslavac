import { describe, expect, it } from "vitest";
import type { RosterEntry } from "@/types/roster";
import { igraci, razdvojiIme } from "./momcad";

describe("razdvojiIme", () => {
  it("zadnja riječ je prezime", () => {
    expect(razdvojiIme("Luka Ivan Lukić")).toEqual({ ime: "Luka Ivan", prezime: "Lukić" });
  });

  it("prezime u verzalu ispred imena", () => {
    expect(razdvojiIme("MARIĆ Luka")).toEqual({ ime: "Luka", prezime: "Marić" });
  });
});

describe("igraci", () => {
  const r = (id: number, displayName: string, position: RosterEntry["position"], jerseyNumber: number | null, captain = false) =>
    ({ id, displayName, position, jerseyNumber, captain }) as RosterEntry;

  it("slaže po liniji pa po broju, izbacuje trenera, oznaku ima samo vratar", () => {
    const lista = igraci([
      r(1, "Bruno Špišić", "napadac", 19),
      r(2, "Marin Tomšić", "vezni", 10, true),
      r(3, "Josip Šulentić", "vratar", 1),
      r(4, "Ivan Trener", "trener", null),
      r(5, "Mario Fajdiga", "vezni", 7),
    ]);

    expect(lista.map((i) => [i.broj, i.pozicija])).toEqual([
      [1, "Vratar"],
      [7, null],
      [10, null],
      [19, null],
    ]);
    expect(lista[2]).toMatchObject({ prezime: "Tomšić", kapetan: true });
  });

  it("kartica vodi na profil igrača kad ima HNS personId, ime u redu ime pa prezime", () => {
    // SAFETY: igraci() čita samo polja koja `r` postavlja i personId.
    const sHns = { ...r(1, "MARIĆ Luka", "vratar", 1), personId: 210819 } as RosterEntry;
    // SAFETY: kao gore.
    const bezHns = { ...r(2, "Novi Igrač", "vratar", 2), personId: 0 } as RosterEntry;

    expect(igraci([sHns, bezHns]).map((i) => i.putanja)).toEqual(["/igraci/luka-maric-210819", null]);
  });

  it("fotka iz HNS-a ima prednost, inače CMS, inače null", () => {
    const oboje = { ...r(1, "Ana Oboje", "vratar", 1), personId: 11, photo: { cardUrl: "https://cdn/ana.jpg" } } as RosterEntry;
    const cms = { ...r(2, "Iva Cms", "vratar", 2), personId: 22, photo: { cardUrl: "https://cdn/iva.jpg" } } as RosterEntry;
    const bez = { ...r(3, "Eva Bez", "vratar", 3), personId: 33, photo: null } as RosterEntry;

    expect(igraci([oboje, cms, bez], { 11: "uuid-a" }).map((i) => i.fotka)).toEqual([
      "/api/images/uuid-a",
      "https://cdn/iva.jpg",
      null,
    ]);
  });
});
