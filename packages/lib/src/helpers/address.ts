/**
 * HNS adresu igrališta piše kao jedan niz "<ulica>, <mjesto>, <država>", a
 * mjesto ponavlja i u zasebnom polju: `",  Zagreb, Hrvatska"` + `"Zagreb"`,
 * ili `"RAKITJE 10437 BESTOVJE,  Rakitje, Hrvatska"` + `"Rakitje"`. Za
 * schema.org `PostalAddress` svaki dio ide u svoje polje: ulica bez mjesta i
 * države, poštanski broj zasebno, a prazna ulica izostaje.
 */

export interface AddressParts {
  streetAddress?: string;
  postalCode?: string;
  addressLocality?: string;
}

const DRZAVE = new Set(["hrvatska", "croatia", "republika hrvatska", "hr"]);

export function hnsAddressParts(address: string | null | undefined, place: string | null | undefined): AddressParts {
  const mjesto = place?.trim().replace(/\s+/g, " ") || null;
  const dijelovi = (address ?? "")
    .split(",")
    .map((d) => d.trim().replace(/\s+/g, " "))
    .filter((d) => d && !DRZAVE.has(d.toLocaleLowerCase("hr")))
    .filter((d) => !mjesto || d.toLocaleLowerCase("hr") !== mjesto.toLocaleLowerCase("hr"));
  const parts: AddressParts = {};
  let ulica = dijelovi[0] ?? "";
  let mjestoIzAdrese: string | null = dijelovi[1] ?? null;
  const posta = ulica.match(/^(.*?)\s*\b(\d{5})\b\s*(.*)$/u);

  if (posta) {
    ulica = posta[1].trim();
    parts.postalCode = posta[2];
    mjestoIzAdrese = posta[3].trim() || mjestoIzAdrese;
  }

  const postaMjesta = mjestoIzAdrese?.match(/^(\d{5})\s+(.+)$/u);

  if (postaMjesta) {
    parts.postalCode ??= postaMjesta[1];
    mjestoIzAdrese = postaMjesta[2];
  }

  if (ulica) parts.streetAddress = ulica;

  const locality = mjesto ?? mjestoIzAdrese;

  if (locality) parts.addressLocality = locality;

  return parts;
}
