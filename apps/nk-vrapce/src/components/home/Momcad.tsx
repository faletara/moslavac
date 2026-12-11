import Link from "next/link";
import KarticaIgraca from "@/components/zajednicko/KarticaIgraca";
import type { Igrac } from "@/lib/momcad";
import Vrpca from "./Vrpca";

/**
 * Seniorska momčad iz CMS-a s fotkama (CMS, inače HNS) u vrpci kartica. Kartica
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
                Naša <em className="crtkano">momčad</em>
              </h2>
              <Link className="vrpca__sve" href="/momcad" prefetch={false} data-p="gore">
                Sve <span className="sr">igrače</span> <span aria-hidden>→</span>
              </Link>
            </header>
          }
        >
          {igraci.map((i) => (
            <KarticaIgraca key={i.id} igrac={i} sizes="(min-width: 1000px) 280px, 62vw" />
          ))}
        </Vrpca>
      </div>
    </section>
  );
}
