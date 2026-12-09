/**
 * Javni R2 bucket iz kojeg CMS servira fotke (novosti, galerije, igrači) i
 * ruta koja ih smanjuje. Odvojeno od `cmsSlika.ts` jer ga uvozi i loader slika,
 * koji ide u klijentski bundle.
 */
export const R2_IZVOR = "https://pub-35bc4cccae554273b4931967f1b01ba9.r2.dev";

export const RUTA_CMS_SLIKA = "/api/slike";
