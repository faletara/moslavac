import "server-only";
import { cache } from "react";
import { ONE_DAY_TTL } from "@/lib/helpers/cacheTtl";
import { putanjaNatjecanja } from "./natjecanje";
import { navigacija, type Navigacija } from "./navigacija";
import { ligaKategorije } from "./raspored";
import { fetchShop } from "./shop";
import { utakmiceSezone } from "./stranicaUtakmice";

async function seniorskaLiga() {
  try {
    return ligaKategorije(await utakmiceSezone(), "seniori");
  } catch (error) {
    console.error("Seniorska liga za navigaciju nije dohvaćena", error);

    return null;
  }
}

/**
 * Navigacija za root layout. Layout dijeli rok renderiranja sa svim rutama, a
 * Next uzima najkraći rok na ruti, pa ovdje svi pozivi traju dan (ADR 0003):
 * Tablica je seniorska liga aktivne sezone, a Shop vodi na sekciju početne
 * samo dok trgovina ima artikle. Pad dohvata HNS-a samo skrije Tablicu.
 */
export const navigacijaKluba = cache(async (): Promise<Navigacija> => {
  const [liga, shop] = await Promise.all([seniorskaLiga(), fetchShop(ONE_DAY_TTL)]);

  return navigacija({ tablica: liga ? putanjaNatjecanja(liga) : null, sekcije: shop ? ["shop"] : [] });
});
