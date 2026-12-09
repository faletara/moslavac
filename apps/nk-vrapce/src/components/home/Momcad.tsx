import Image from "next/image";
import Link from "next/link";
import type { Igrac } from "@/lib/momcad";
import Vrpca from "./Vrpca";

function Kartica({ igrac }: { igrac: Igrac }) {
  const kartica = (
    <article className={`igrac${igrac.kapetan ? " igrac--kap" : ""}`}>
      <div className="igrac__foto">
        {igrac.fotka ? (
          <Image src={igrac.fotka} alt="" fill sizes="(min-width: 1000px) 280px, 62vw" draggable={false} />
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

/**
 * Seniorska momčad iz CMS-a s fotkama (HNS, inače CMS) u vrpci kartica. Kartica
 * je fotka na svijetloj podlozi i plavi blok s brojem i imenom (kao Hajduk);
 * kapetan ima zlatni blok i naljepnicu na fotki.
 */
export default function Momcad({ igraci }: { igraci: Igrac[] }) {
  if (igraci.length === 0) return null;

  return (
    <section className="momcad" id="momcad" aria-labelledby="momcad-naslov">
      <div className="omot">
        <Vrpca
          label="Igrači seniorske momčadi"
          stavka={{ prethodni: "Prethodni igrači", sljedeci: "Sljedeći igrači" }}
          glava={
            <header className="vrpca__glava">
              <h2 className="glava__naslov" id="momcad-naslov" data-p="naslov">
                Momčad
              </h2>
              <Link className="vrpca__sve" href="/momcad" prefetch={false} data-p="gore">
                Sve <span className="sr">igrače</span> <span aria-hidden>→</span>
              </Link>
            </header>
          }
        >
          {igraci.map((i) => (
            <Kartica key={i.id} igrac={i} />
          ))}
        </Vrpca>
      </div>
    </section>
  );
}
