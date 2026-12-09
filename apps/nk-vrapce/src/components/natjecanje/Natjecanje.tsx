import { Fragment } from "react";
import { LegendaForme, Forma } from "@/components/zajednicko/Forma";
import Mrvice from "@/components/zajednicko/Mrvice";
import { dodatakRezultata } from "@/lib/format";
import { pluralForm } from "@/lib/helpers/plural";
import { isFinished } from "@/lib/hns/matchStatus";
import { kategorijaZaSlug, putanjaRasporeda } from "@/lib/raspored";
import { slugify } from "@/lib/helpers/slug";
import { competitionLabel } from "@/lib/format";
import {
  breadcrumbNatjecanja,
  jeKup,
  nasIshod,
  nasPolozaj,
  nazivNatjecanja,
  punNaziv,
  sidraNatjecanja,
  type NasPolozaj,
} from "@/lib/natjecanje";
import { oznakaSezone, sezonaIzNaziva } from "@/lib/sezona";
import { BASE_URL } from "@/lib/siteUrl";
import type { PodaciNatjecanja } from "@/lib/stranicaNatjecanja";
import type { Competition, Match } from "@/types/hns";
import { Kartoni, koloKupa, NaseUtakmice, Pilula, Strijelci, Tablica } from "./Sekcije";
import TrakaSidara from "./TrakaSidara";
import "./natjecanje.css";
import Dodatak from "@/components/zajednicko/Dodatak";

const BOD = { one: "bod", few: "boda", many: "bodova" };

/** Broj na pločicama semafora s početne, znamenka po pločici. */
function Plocice({ broj, mi, znamenki = 1 }: { broj: number; mi?: boolean; znamenki?: number }) {
  const z = String(broj).padStart(znamenki, " ").split("");

  return (
    <span className="natj-polozaj__plocice" aria-hidden>
      {z.map((c, i) => (
        <span key={i} className={`plocica${mi ? " plocica--mi" : ""}${c === " " ? " plocica--prazna" : ""}`}>
          <span className="plocica__z">{c === " " ? "" : c}</span>
        </span>
      ))}
    </span>
  );
}

/** Naše mjesto i bodovi kao semafor u heroju; na mobitelu sažeto ispod naslova. */
function Polozaj({ polozaj }: { polozaj: NasPolozaj }) {
  const bod = pluralForm(polozaj.bodovi, BOD);
  const znamenki = Math.max(String(polozaj.mjesto).length, String(polozaj.bodovi).length);

  return (
    <dl className="natj-polozaj" aria-label="Vrapče na tablici">
      <div className="natj-polozaj__stavka">
        <dt>Mjesto</dt>
        <dd>
          <Plocice broj={polozaj.mjesto} mi znamenki={znamenki} />
          <span className="sr">{polozaj.mjesto}.</span>
        </dd>
      </div>
      <div className="natj-polozaj__stavka">
        <dt>{bod}</dt>
        <dd>
          <Plocice broj={polozaj.bodovi} znamenki={znamenki} />
          <span className="sr">{polozaj.bodovi}</span>
        </dd>
      </div>
      {polozaj.forma.length > 0 && (
        <div className="natj-polozaj__forma">
          <dt>Forma</dt>
          <dd>
            <Forma forma={polozaj.forma} className="natj-polozaj__niz" />
            <LegendaForme className="natj-polozaj__legenda" />
          </dd>
        </div>
      )}
    </dl>
  );
}

/** Kup nema tablicu: u heroju stoji zadnje odigrano kolo i naš ishod u njemu. */
function KupPolozaj({ zadnja, ourTeamId }: { zadnja: Match; ourTeamId: number }) {
  const kolo = koloKupa(zadnja.round);
  const ishod = nasIshod(zadnja, ourTeamId);
  const { home, away } = zadnja.score;
  const dodatak = dodatakRezultata(zadnja.score);
  const doma = zadnja.homeTeam?.id === ourTeamId;
  const [nasiPenali, njihoviPenali] = doma
    ? [home.penalties, away.penalties]
    : [away.penalties, home.penalties];
  // u kupu poraz, i na jedanaesterce, znači kraj
  const ispali =
    ishod === "L" || (nasiPenali != null && njihoviPenali != null && nasiPenali < njihoviPenali);

  return (
    <dl className="natj-polozaj natj-polozaj--kup" aria-label="Vrapče u kupu">
      <div className="natj-polozaj__stavka">
        <dt>{ispali ? "Ispali u" : "Zadnje kolo"}</dt>
        <dd className="natj-polozaj__rez">
          <span className="natj-polozaj__kolo">{kolo.glavno}</span>
          {kolo.pod !== "kolo" && <small>{kolo.pod}</small>}
        </dd>
      </div>
      <div className="natj-polozaj__stavka">
        <dt>Rezultat</dt>
        <dd className="natj-polozaj__rez">
          <span>
            {home.current}:{away.current}
          </span>
          {dodatak && <small className="mono"><Dodatak tekst={dodatak} /></small>}
          {ishod && <Pilula ishod={ishod} />}
        </dd>
      </div>
    </dl>
  );
}

/** Stranica rasporeda kategorije natjecanja, za mrvice. */
function kategorijaNatjecanja(natjecanje: Competition) {
  return kategorijaZaSlug(slugify(competitionLabel(natjecanje.name).uzrast));
}

export default function Natjecanje({ natjecanje, podaci }: { natjecanje: Competition; podaci: PodaciNatjecanja }) {
  const { ourTeamId, tablica, utakmice, strijelci, kartoni } = podaci;
  const { naziv, kategorija } = nazivNatjecanja(natjecanje);
  const pocetak = sezonaIzNaziva(natjecanje.name);
  const sezona = pocetak == null ? null : oznakaSezone(pocetak);
  const sidra = sidraNatjecanja({ imaTablicu: tablica.vrsta !== "nema" });
  const polozaj = nasPolozaj(tablica, ourTeamId);
  const kategorijaRasporeda = kategorijaNatjecanja(natjecanje);
  const zadnjaUKupu = jeKup(natjecanje) ? ([...utakmice].reverse().find(isFinished) ?? null) : null;

  return (
    <article className="natj">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbNatjecanja(natjecanje, BASE_URL)) }}
      />

      <header className="natj-heroj">
        <div className="omot natj-heroj__omot">
          <div className="natj-heroj__glavno">
            <Mrvice
              stavke={[
                { naziv: "Početna", href: "/" },
                { naziv: "Utakmice", href: "/utakmice" },
                ...(kategorijaRasporeda
                  ? [{ naziv: kategorijaRasporeda.naziv, href: putanjaRasporeda(kategorijaRasporeda) }]
                  : []),
                { naziv },
              ]}
            />
            <p className="natj-heroj__vrh">
              <span className="oznaka oznaka--uzrast">{kategorija}</span>
              {sezona && <span className="natj-heroj__sezona mono">{sezona}</span>}
            </p>
            <h1 className="natj-heroj__naslov">
              {/* riječ se ne lomi na crtici ("ZNS-a") */}
              {naziv.split(" ").map((rijec, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  <span className="natj-heroj__rijec">
                    {/* padežni nastavak kratice ostaje malim slovom ("ZNS-a") */}
                    {rijec.match(/^(.*[A-ZČĆĐŠŽ]-)([a-zčćđšž]+)$/u) ? (
                      <>
                        {rijec.replace(/-[a-zčćđšž]+$/u, "-")}
                        <span className="natj-heroj__nastavak">{rijec.split("-").pop()}</span>
                      </>
                    ) : (
                      rijec
                    )}
                  </span>
                </Fragment>
              ))}
            </h1>
          </div>
          {polozaj ? (
            <Polozaj polozaj={polozaj} />
          ) : (
            zadnjaUKupu && <KupPolozaj zadnja={zadnjaUKupu} ourTeamId={ourTeamId} />
          )}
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
