import Image from "next/image";
import Link from "next/link";
import { TabsPanel } from "@/components/sdk/tabs";
import { Semafor, VrhDvoboja } from "@/components/utakmica/Heroj";
import { formatDatum, naslovVijesti } from "@/lib/format";
import { pluralForm } from "@/lib/helpers/plural";
import { breadcrumbNovosti, newsArticleJsonLd, putanjaNovosti } from "@/lib/novosti";
import { apsolutniUrl } from "@/lib/seo";
import { BASE_URL } from "@/lib/siteUrl";
import type { PodaciClanka } from "@/lib/stranicaNovosti";
import { stanjeUtakmice } from "@/lib/utakmica";
import type { News } from "@/types/news";
import Dijeli from "./Dijeli";
import Galerija from "./Galerija";
import Kartica from "./Kartica";
import Mrvice from "@/components/zajednicko/Mrvice";
import KarticaUtakmice from "./KarticaUtakmice";
import TaboviClanka from "./TaboviClanka";
import "./novosti.css";

/** Prazan odlomak iz CMS uređivača (`<p><br /></p>`) inače radi rupu u tekstu. */
function bezPraznihOdlomaka(html: string): string {
  return html.replace(/<p>(\s|<br\s*\/?>)*<\/p>/g, "");
}

const FOTOGRAFIJA = { one: "fotografija", few: "fotografije", many: "fotografija" };

/**
 * Heroj članka u noćnoj plavoj utakmice. Članak o utakmici (`sourceMatchId`)
 * nosi isti semafor kao stranica utakmice, pa ne treba dobru fotku; ostali
 * imaju samo datum i naslov.
 */
function Heroj({ n, podaci }: { n: News; podaci: PodaciClanka }) {
  const { utakmica: u, dogadaji, ourTeamId } = podaci;

  return (
    <header className={`dvoboj clanak-heroj${u ? " clanak-heroj--utakmica" : ""}`}>
      <div className="omot clanak-heroj__omot">
        <Mrvice
          className="clanak-heroj__put"
          stavke={[{ naziv: "Početna", href: "/" }, { naziv: "Novosti", href: "/novosti" }, { naziv: naslovVijesti(n.title) }]}
        />
        {u && (
          <div className="clanak-heroj__utakmica">
            <VrhDvoboja m={u.utakmica} />
            <Semafor m={u.utakmica} stanje={stanjeUtakmice(u.utakmica)} dogadaji={dogadaji} ourTeamId={ourTeamId} />
          </div>
        )}
        <div className="clanak-heroj__tekst">
          <time className="clanak-heroj__datum mono" dateTime={n.date}>
            {formatDatum(Date.parse(n.date))}
          </time>
          <h1 className="clanak-heroj__naslov">{naslovVijesti(n.title)}</h1>
        </div>
      </div>
    </header>
  );
}

function Vijest({ n, podaci }: { n: News; podaci: PodaciClanka }) {
  const naslov = naslovVijesti(n.title);
  const broj = n.imagePaths.length;

  return (
    <div className="clanak__stupac">
      {n.excerpt && <p className="clanak__lead">{n.excerpt}</p>}
      {n.thumbnailPath && (
        <figure className="clanak__naslovna">
          <Image src={n.thumbnailPath} alt="" fill preload fetchPriority="high" sizes="(min-width: 860px) 780px, 100vw" />
        </figure>
      )}
      {n.content && <div className="clanak__tekst" dangerouslySetInnerHTML={{ __html: bezPraznihOdlomaka(n.content) }} />}
      {broj > 0 && (
        <a className="clanak__na-galeriju" href="#galerija">
          <span className="clanak__slicice" aria-hidden>
            {n.imagePaths.slice(0, 3).map((src) => (
              <Image key={src} src={src} alt="" width={96} height={96} sizes="48px" />
            ))}
          </span>
          <span>
            Galerija <span className="mono">· {broj} {pluralForm(broj, FOTOGRAFIJA)}</span>
          </span>
          <span aria-hidden>→</span>
        </a>
      )}
      {podaci.utakmica && <KarticaUtakmice u={podaci.utakmica} ourTeamId={podaci.ourTeamId} />}
      <Dijeli url={apsolutniUrl(BASE_URL, putanjaNovosti(n))} naslov={naslov} />
    </div>
  );
}

/**
 * Članak kao mali match centre (smjer B, Athletic): heroj, pa VIJEST ·
 * GALERIJA kad galerija postoji (s jednim tabom traka nestaje), na kraju
 * kartica utakmice, dijeljenje i "Još novosti".
 */
export default function Clanak({ n, podaci, logo }: { n: News; podaci: PodaciClanka; logo: string }) {
  const jsonLd = [newsArticleJsonLd(n, { baseUrl: BASE_URL, klub: "NK Vrapče", logo }), breadcrumbNovosti(n, BASE_URL)];
  const imaGaleriju = n.imagePaths.length > 0;

  return (
    <article className="clanak">
      {jsonLd.map((node) => (
        <script
          key={node["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }}
        />
      ))}
      <Heroj n={n} podaci={podaci} />

      {imaGaleriju ? (
        <TaboviClanka>
          <div className="omot clanak__tijelo">
            <TabsPanel value="vijest" keepMounted className="panel">
              <Vijest n={n} podaci={podaci} />
            </TabsPanel>
            <TabsPanel value="galerija" keepMounted className="panel">
              <h2 className="sr">Galerija</h2>
              <Galerija slike={n.imagePaths} naslov={naslovVijesti(n.title)} />
            </TabsPanel>
          </div>
        </TaboviClanka>
      ) : (
        <div className="omot clanak__tijelo">
          <Vijest n={n} podaci={podaci} />
        </div>
      )}

      {podaci.jos.length > 0 && (
        <section className="jos" aria-labelledby="jos-naslov">
          <div className="omot">
            <div className="jos__glava">
              <h2 className="jos__naslov" id="jos-naslov">
                Još <em>novosti</em>
              </h2>
              <Link href="/novosti" className="jos__sve">
                Sve novosti <span aria-hidden>→</span>
              </Link>
            </div>
            <div className="jos__mreza">
              {podaci.jos.map((j) => (
                <Kartica key={j.id} n={j} naslov="h3" />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
