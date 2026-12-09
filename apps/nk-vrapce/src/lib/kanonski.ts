/**
 * Kanonski slug: jedna odluka za sve dinamičke rute (utakmica, natjecanje,
 * novost, igrač, kategorija kadra). Ruta zna entitet iz adrese, a ova odluka
 * kaže prikazuje li ga, šalje 308 na kanonsku adresu ili vraća 404.
 */

export type OdlukaSluga = { vrsta: "prikazi" } | { vrsta: "preusmjeri"; putanja: string } | { vrsta: "nema" };

/** HNS id (ili CMS id) iz zadnjeg dijela sluga; `null` kad slug ne završava pozitivnim brojem. */
export function idIzSluga(slug: string): number | null {
  const zadnji = slug.split("-").at(-1) ?? "";

  if (!/^\d+$/.test(zadnji)) return null;

  const id = Number(zadnji);

  return id > 0 ? id : null;
}

/**
 * Što ruta radi s adresom kad zna entitet: prikaz kad je slug kanonski, 308
 * na kanonsku putanju kad nije, 404 kad entiteta nema. `putanja` je oblik
 * `/<ruta>/<kanonski slug>`, pa se slug čita iz njezina zadnjeg dijela.
 */
export function odlukaSluga<T>(slug: string, entitet: T | null | undefined, putanja: (t: T) => string): OdlukaSluga {
  if (entitet == null) return { vrsta: "nema" };

  const kanonska = putanja(entitet);

  return kanonska.split("/").at(-1) === slug ? { vrsta: "prikazi" } : { vrsta: "preusmjeri", putanja: kanonska };
}
