import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export interface PodaciKartice {
  broj: number | null;
  ime: string;
  prezime: string;
  pozicija: string | null;
  kapetan: boolean;
  fotka: string | null;
  putanja: string | null;
}

/**
 * Kartica igrača s početne (sekcija Momčad): fotka na svijetloj podlozi,
 * ispod plavi blok s brojem, linijom i imenom (kao Hajduk); kapetan ima
 * zlatni blok i naljepnicu na fotki. `dodatak` ide u plavi blok ispod imena.
 */
export default function KarticaIgraca({
  igrac,
  sizes,
  dodatak,
  izvorFotke,
}: {
  igrac: PodaciKartice;
  sizes: string;
  dodatak?: ReactNode;
  /** `hns` za sirovu HNS fotku, koja dobije blagi prijelaz u plavi blok. */
  izvorFotke?: "cms" | "hns" | null;
}) {
  const kartica = (
    <article className={`igrac${igrac.kapetan ? " igrac--kap" : ""}`}>
      <div className="igrac__foto" data-izvor={izvorFotke ?? undefined}>
        {igrac.fotka ? (
          <Image src={igrac.fotka} alt="" fill sizes={sizes} draggable={false} />
        ) : (
          <Image src="/grb-336.webp" alt="" width={336} height={340} className="igrac__grb" />
        )}
        {igrac.kapetan && <span className="naljepnica naljepnica--zlato igrac__kap">Kapetan</span>}
      </div>
      <div className="igrac__info">
        <span className="igrac__broj" aria-hidden>
          {igrac.broj ?? ""}
        </span>
        {igrac.pozicija && <p className="igrac__poz">{igrac.pozicija}</p>}
        <h3 className="igrac__ime">
          {igrac.ime} <b>{igrac.prezime}</b>
          <span className="sr">
            {igrac.broj != null && `, broj ${igrac.broj}`}
            {igrac.kapetan && ", kapetan"}
          </span>
        </h3>
        {dodatak}
      </div>
    </article>
  );

  if (!igrac.putanja) return kartica;

  return (
    <Link href={igrac.putanja} className="igrac__veza" prefetch={false} draggable={false}>
      {kartica}
    </Link>
  );
}
