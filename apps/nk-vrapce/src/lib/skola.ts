import { sezonaZaDatum } from "./sezona";

/** Uzrasti od najmlađeg; svaki obuhvaća dva godišta, a zagići počinju s 8 godina na početku sezone. */
const UZRASTI = ["Zagići", "Limači", "Mlađi pioniri", "Pioniri", "Kadeti", "Juniori"] as const;
const NAJMLADI = 8;

export interface Uzrast {
  ime: (typeof UZRASTI)[number];
  godista: [number, number];
}

/**
 * Uzrasti s godištima za sezonu koja je u tijeku na `nowMs`. Sezona se mijenja
 * u kolovozu (`sezonaZaDatum`), pa se godišta svake godine pomaknu sama:
 * zagići 2026./27. su 2018. i 2019., a 2027./28. su 2019. i 2020.
 */
export function uzrasti(nowMs: number): Uzrast[] {
  const pocetak = sezonaZaDatum(nowMs);

  return UZRASTI.map((ime, i) => {
    const starije = pocetak - NAJMLADI - 2 * i;

    return { ime, godista: [starije, starije + 1] };
  });
}
