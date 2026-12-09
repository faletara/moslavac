import Link from "next/link";
import { Fragment } from "react";
import { pluralForm } from "@/lib/helpers/plural";
import {
  breadcrumbNatjecanja,
  nasPolozaj,
  nazivNatjecanja,
  punNaziv,
  sidraNatjecanja,
  type NasPolozaj,
} from "@/lib/natjecanje";
import { oznakaSezone, sezonaIzNaziva } from "@/lib/sezona";
import { BASE_URL } from "@/lib/siteUrl";
import type { PodaciNatjecanja } from "@/lib/stranicaNatjecanja";
import type { Competition } from "@/types/hns";
import { Kartoni, NaseUtakmice, Pilula, Strijelci, Tablica } from "./Sekcije";
import TrakaSidara from "./TrakaSidara";
import "./natjecanje.css";

const BOD = { one: "bod", few: "boda", many: "bodova" };

/** Broj na pločicama semafora s početne, znamenka po pločici. */
function Plocice({ broj, mi }: { broj: number; mi?: boolean }) {
  return (
    <span className="natj-polozaj__plocice" aria-hidden>
      {String(broj)
        .split("")
        .map((z, i) => (
          <span key={i} className={`plocica${mi ? " plocica--mi" : ""}`}>
            <span className="plocica__z">{z}</span>
          </span>
        ))}
    </span>
  );
}

/** Naše mjesto i bodovi kao semafor u heroju; na mobitelu sažeto ispod naslova. */
function Polozaj({ polozaj }: { polozaj: NasPolozaj }) {
  const bod = pluralForm(polozaj.bodovi, BOD);

  return (
    <dl className="natj-polozaj" aria-label="Vrapče na tablici">
      <div className="natj-polozaj__stavka">
        <dt>Mjesto</dt>
        <dd>
          <Plocice broj={polozaj.mjesto} mi />
          <span className="sr">{polozaj.mjesto}.</span>
        </dd>
      </div>
      <div className="natj-polozaj__stavka">
        <dt>{bod}</dt>
        <dd>
          <Plocice broj={polozaj.bodovi} />
          <span className="sr">{polozaj.bodovi}</span>
        </dd>
      </div>
      {polozaj.forma.length > 0 && (
        <div className="natj-polozaj__forma">
          <dt>Forma</dt>
          <dd>
            {polozaj.forma.map((ishod, i) => (
              <Pilula key={i} ishod={ishod} />
            ))}
          </dd>
        </div>
      )}
    </dl>
  );
}

export default function Natjecanje({ natjecanje, podaci }: { natjecanje: Competition; podaci: PodaciNatjecanja }) {
  const { ourTeamId, tablica, utakmice, strijelci, kartoni } = podaci;
  const { naziv, kategorija } = nazivNatjecanja(natjecanje);
  const pocetak = sezonaIzNaziva(natjecanje.name);
  const sezona = pocetak == null ? null : oznakaSezone(pocetak);
  const sidra = sidraNatjecanja({ imaTablicu: tablica.vrsta !== "nema" });
  const polozaj = nasPolozaj(tablica, ourTeamId);

  return (
    <article className="natj">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbNatjecanja(natjecanje, BASE_URL)) }}
      />

      <header className="natj-heroj">
        <div className="omot natj-heroj__omot">
          <div className="natj-heroj__glavno">
            <p className="natj-heroj__vrh">
              <Link href="/" className="natj-heroj__put">
                Početna
              </Link>
              <span className="oznaka natj-heroj__kategorija">{kategorija}</span>
              {sezona && <span className="natj-heroj__sezona">{sezona}</span>}
            </p>
            <h1 className="natj-heroj__naslov">
              {/* riječ se ne lomi na crtici ("ZNS-a") */}
              {naziv.split(" ").map((rijec, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  <span className="natj-heroj__rijec">{rijec}</span>
                </Fragment>
              ))}
            </h1>
          </div>
          {polozaj && <Polozaj polozaj={polozaj} />}
        </div>
      </header>

      <TrakaSidara sidra={sidra} />

      {tablica.vrsta !== "nema" && <Tablica prikaz={tablica} ourTeamId={ourTeamId} natjecanje={punNaziv(natjecanje)} />}
      <NaseUtakmice utakmice={utakmice} ourTeamId={ourTeamId} />
      <div className="natj-sekcija natj-statistika">
        <div className="omot natj-statistika__mreza">
          <Strijelci strijelci={strijelci} utakmice={utakmice} ourTeamId={ourTeamId} />
          <Kartoni kartoni={kartoni} utakmice={utakmice} />
        </div>
      </div>
    </article>
  );
}
