import Image from "next/image";
import Link from "next/link";
import { formatDatum, naslovVijesti } from "@/lib/format";
import { putanjaNovosti as putanja } from "@/lib/novosti";
import type { News } from "@/types/news";

function Slika({ vijest, sizes }: { vijest: News; sizes: string }) {
  return (
    <div className={`vijest__slika${vijest.thumbnailPath ? "" : " vijest__slika--grb"}`}>
      {vijest.thumbnailPath ? (
        <Image src={vijest.thumbnailPath} alt="" width={1280} height={960} sizes={sizes} />
      ) : (
        <Image src="/grb-336.webp" alt="" width={336} height={340} sizes="96px" />
      )}
    </div>
  );
}

/**
 * Četiri najnovije vijesti iz CMS-a odmah ispod heroja: glavna lijevo kao plakat
 * (naslov preko fotke na tamnoplavom prijelazu), tri manje desno s malom fotkom.
 */
export default function Novosti({ vijesti }: { vijesti: News[] }) {
  const [glavna, ...ostale] = vijesti;

  if (!glavna) return null;

  return (
    <section className="novosti omot" id="novosti" aria-labelledby="novosti-naslov">
      <header className="glava glava--sve">
        <h2 className="glava__naslov" id="novosti-naslov" data-p="naslov">
          Što je <em>novo</em>
        </h2>
        <Link className="vrpca__sve" href="/novosti" prefetch={false} data-p="gore">
          Sve <span className="sr">novosti</span> <span aria-hidden>→</span>
        </Link>
      </header>
      <div className="novosti__mreza">
        <article className="vijest vijest--glavna" data-p="vijest">
          <Link href={putanja(glavna)} prefetch={false} className="vijest__veza">
            <Slika vijest={glavna} sizes="(min-width: 1000px) 58vw, 100vw" />
            <div className="vijest__plakat">
              <time className="vijest__datum" dateTime={glavna.date}>
                {formatDatum(Date.parse(glavna.date))}
              </time>
              <h3 className="vijest__naslov">{naslovVijesti(glavna.title)}</h3>
            </div>
          </Link>
        </article>

        {ostale.length > 0 && (
          <ul className="novosti__popis">
            {ostale.map((v) => (
              <li key={v.id} data-p="vijest">
                <article className="vijest vijest--mala">
                  <Link href={putanja(v)} prefetch={false} className="vijest__veza">
                    <Slika vijest={v} sizes="(min-width: 1000px) 12vw, 30vw" />
                    <div className="vijest__tekst">
                      <time className="vijest__datum" dateTime={v.date}>
                        {formatDatum(Date.parse(v.date))}
                      </time>
                      <h3 className="vijest__naslov">{naslovVijesti(v.title)}</h3>
                    </div>
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
