import "server-only";
import { cache } from "react";
import { putanjaNatjecanja } from "./natjecanje";
import { navigacija, type Poveznica } from "./navigacija";
import { ligaKategorije } from "./raspored";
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
 * Next uzima najkraći rok na ruti, pa utakmice sezone traju dan kao na
 * stranicama utakmica (ADR 0003). Tablica je seniorska liga aktivne sezone;
 * pad dohvata HNS-a samo skrije Tablicu.
 */
export const navigacijaKluba = cache(async (): Promise<Poveznica[]> => {
  const liga = await seniorskaLiga();

  return navigacija({ tablica: liga ? putanjaNatjecanja(liga) : null });
});
