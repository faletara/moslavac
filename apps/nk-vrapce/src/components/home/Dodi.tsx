import Image from "next/image";
import { KLUB } from "@/lib/club";

/**
 * Igralište kao plakat: fotka preko cijele širine, tamnoplavi prijelaz odozdo,
 * adresa i gumb za kartu. Kontakti su u podnožju.
 */
export default function Dodi() {
  return (
    <section className="dodi" id="dodi" aria-labelledby="dodi-naslov">
      <div className="dodi__slika">
        <Image
          src="/stadion.jpg"
          alt="Igralište na Aleji Bologne: plava sjedala, žuta ograda i stabla iza terena"
          width={1920}
          height={1279}
          sizes="100vw"
        />
      </div>
      <div className="omot dodi__omot">
        <p className="dodi__oznaka" data-p="gore">
          Dođi na utakmicu
        </p>
        <h2 className="dodi__naslov" id="dodi-naslov" data-p="naslov">
          {KLUB.adresa}
        </h2>
        <a className="gumb gumb--zlato dodi__gumb" href={KLUB.karta} target="_blank" rel="noopener" data-p="gore">
          Otvori kartu <span aria-hidden>↗</span>
        </a>
      </div>
    </section>
  );
}
