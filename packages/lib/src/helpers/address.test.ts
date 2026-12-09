import { describe, expect, it } from "vitest";
import { hnsAddressParts } from "./address";

describe("hnsAddressParts", () => {
  it("prazna ulica izostaje, mjesto i država ne ulaze u ulicu", () => {
    expect(hnsAddressParts(",  Zagreb, Hrvatska", "Zagreb")).toEqual({ addressLocality: "Zagreb" });
  });

  it("poštanski broj u svoje polje, mjesto iz HNS polja", () => {
    expect(hnsAddressParts("RAKITJE 10437 BESTOVJE,  Rakitje, Hrvatska", "Rakitje")).toEqual({
      streetAddress: "RAKITJE",
      postalCode: "10437",
      addressLocality: "Rakitje",
    });
  });

  it("obična ulica ostaje kakva jest", () => {
    expect(hnsAddressParts("Aleja Bologne 2", "Zagreb")).toEqual({
      streetAddress: "Aleja Bologne 2",
      addressLocality: "Zagreb",
    });
  });

  it("bez mjesta: mjesto iz adrese ili iza poštanskog broja", () => {
    expect(hnsAddressParts("Ulica 1, 10000 Zagreb", null)).toEqual({
      streetAddress: "Ulica 1",
      postalCode: "10000",
      addressLocality: "Zagreb",
    });
    expect(hnsAddressParts(null, null)).toEqual({});
  });
});
