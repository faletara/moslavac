import Image from "next/image";
import Link from "next/link";
import Crest from "@/components/home/Crest";
import TrakaSidara from "@/components/natjecanje/TrakaSidara";
import { Pilula } from "@/components/natjecanje/Sekcije";
import "@/components/natjecanje/natjecanje.css";
import { Karton, Lopta } from "@/components/utakmica/Ikone";
import { LegendaForme } from "@/components/zajednicko/Forma";
import Mrvice from "@/components/zajednicko/Mrvice";
import { dodatakRezultata, formatDatum, shortTeamName } from "@/lib/format";
import { pluralForm } from "@/lib/helpers/plural";
import type { BlokNatjecanja, BrojkeNatjecanja, NastupIgraca, OsobaIgraca } from "@/lib/igrac";
import { razdvojiIme } from "@/lib/momcad";
import type { PodaciIgraca } from "@/lib/stranicaIgraca";
import Nastupi from "./Nastupi";
import "./igrac.css";

const NASTUP = { one: "nastup", few: "nastupa", many: "nastupa" };
const GOL = { one: "gol", few: "gola", many: "golova" };
const MINUTA = { one: "minuta", few: "minute", many: "minuta" };
const ZUTI = { one: "žuti karton", few: "žuta kartona", many: "žutih kartona" };
const CRVENI = { one: "crveni karton", few: "crvena kartona", many: "crvenih kartona" };

/** "Treća NL Centar" uz kategoriju kad nije seniorska ("Prva NL Centar · Juniori"). */
function NazivBloka({ b }: { b: BlokNatjecanja }) {
  return b.seniori ? <>{b.naziv}</> : <>{`${b.naziv} · ${b.kategorija}`}</>;
}

/** Brojke natjecanja kao pločice, bez zbroja kroz natjecanja; crveni samo kad ih ima. */
function Brojke({ brojke, varijanta }: { brojke: BrojkeNatjecanja; varijanta: "heroj" | "blok" }) {
  const { nastupi, minute, golovi, zuti, crveni } = brojke;

  return (
    <dl className={`prf-brojke prf-brojke--${varijanta}${crveni > 0 ? " prf-brojke--pet" : ""}`}>
      <div className="prf-brojka">
        <dt>Nastupi</dt>
        <dd>
          <span className="prf-brojka__v">{nastupi}</span>
          <span className="sr"> {pluralForm(nastupi, NASTUP)}</span>
        </dd>
      </div>
      <div className={`prf-brojka${minute == null ? " prf-brojka--nema" : ""}`}>
        <dt>Minute</dt>
        <dd>
          {minute == null ? (
            <>
              <span className="prf-brojka__v" aria-hidden>
                –
              </span>
              {varijanta === "blok" && (
                <span className="prf-brojka__pod" aria-hidden>
                  HNS ne vodi
                </span>
              )}
              <span className="sr">HNS za ovo natjecanje ne vodi minute</span>
            </>
          ) : (
            <>
              <span className="prf-brojka__v">{minute.toLocaleString("hr")}</span>
              <span className="sr"> {pluralForm(minute, MINUTA)}</span>
            </>
          )}
        </dd>
      </div>
      <div className="prf-brojka">
        <dt>Golovi</dt>
        <dd>
          <span className="prf-brojka__v">{golovi}</span>
          <span className="sr"> {pluralForm(golovi, GOL)}</span>
        </dd>
      </div>
      <div className="prf-brojka prf-brojka--karton">
        <dt>Žuti kartoni</dt>
        <dd>
          <span className="prf-brojka__v">{zuti}</span>
          <Karton boja="zuti" />
          <span className="sr"> {pluralForm(zuti, ZUTI)}</span>
        </dd>
      </div>
      {crveni > 0 && (
        <div className="prf-brojka prf-brojka--karton">
          <dt>Crveni kartoni</dt>
          <dd>
            <span className="prf-brojka__v">{crveni}</span>
            <Karton boja="crveni" />
            <span className="sr"> {pluralForm(crveni, CRVENI)}</span>
          </dd>
        </div>
      )}
    </dl>
  );
}

/** Bez fotke heroj nosi inicijale i grb na plavoj plohi, s brojem kad je poznat. */
function Okvir({ ime, fotka, broj }: { ime: string; fotka: string | null; broj: number | null }) {
  const { ime: imena, prezime } = razdvojiIme(ime);
  const inicijali = `${imena.charAt(0)}${prezime.charAt(0)}`.toLocaleUpperCase("hr");

  return (
    <figure className={`prf-okvir${fotka ? "" : " prf-okvir--bez"}`} aria-hidden>
      {broj != null && <span className="prf-okvir__broj">{broj}</span>}
      {fotka ? (
        <Image src={fotka} alt="" fill sizes="(min-width: 1024px) 400px, 112px" className="prf-okvir__foto" loading="eager" />
      ) : (
        <>
          <Image src="/grb-336.webp" alt="" width={336} height={340} className="prf-okvir__grb" />
          <span className="prf-okvir__inicijali">{inicijali}</span>
        </>
      )}
    </figure>
  );
}

/** Prvi blok je natjecanje iz heroja: njegove brojke već stoje gore, pa ih ne ponavlja. */
function Blok({ b, otvoren, brojke }: { b: BlokNatjecanja; otvoren: boolean; brojke: boolean }) {
  return (
    <section id={`natjecanje-${b.natjecanje.id}`} className="prf-blok" aria-labelledby={`naslov-${b.natjecanje.id}`}>
      <header className="prf-traka-naslova">
        <div className="omot prf-traka-naslova__omot">
          <span className={`oznaka prf-traka-naslova__kat`}>{b.kategorija}</span>
          <h2 id={`naslov-${b.natjecanje.id}`} className="prf-traka-naslova__h">
            {b.naziv}
          </h2>
          {b.sezona && <span className="prf-traka-naslova__sezona">{b.sezona}</span>}
          <Link href={b.putanja} className="prf-traka-naslova__veza" prefetch={false}>
            Tablica i utakmice <span aria-hidden>→</span>
          </Link>
        </div>
      </header>
      <div className="omot prf-blok__tijelo">
        {brojke && <Brojke brojke={b.brojke} varijanta="blok" />}
        <Nastupi otvoren={otvoren} broj={b.nastupi.length}>
          <NizNastupa nastupi={b.nastupi} />
        </Nastupi>
      </div>
    </section>
  );
}

function Protivnik({ n }: { n: NastupIgraca }) {
  const m = n.utakmica;
  const doma = m.teamSide === "home";
  const protivnik = doma ? m.awayTeam : m.homeTeam;

  return (
    <span className="prf-nastup__protivnik">
      <span className="prf-nastup__strana" title={doma ? "Domaćin" : "Gost"}>
        <span aria-hidden>{doma ? "D" : "G"}</span>
        <span className="sr">{doma ? "doma protiv" : "u gostima kod"}</span>
      </span>
      <Crest team={protivnik} ourTeamId={-1} size={24} className="prf-nastup__grb" />
      <span className="prf-nastup__ime">{protivnik ? shortTeamName(protivnik.name) : "Protivnik"}</span>
    </span>
  );
}

/** Rezultat kao svugdje na stranici: domaćin prvi; naš ishod nosi pločica P/N/I. */
function Rezultat({ n }: { n: NastupIgraca }) {
  const { home, away } = n.utakmica.score;

  if (home.current == null || away.current == null) return <span className="prf-nastup__rez prf-nastup__rez--nema">–:–</span>;

  const dodatak = dodatakRezultata(n.utakmica.score);

  return (
    <span className="prf-nastup__rez">
      {home.current}
      <i>:</i>
      {away.current}
      {dodatak && <small className="prf-nastup__dodatak">{dodatak}</small>}
    </span>
  );
}

function NizNastupa({ nastupi }: { nastupi: NastupIgraca[] }) {
  if (nastupi.length === 0) {
    return <p className="prf-prazno-malo">HNS nije objavio popis utakmica za ovo natjecanje.</p>;
  }

  return (
    <>
    <LegendaForme
      className="prf-nastupi__legenda"
      dodatno={[
        { znak: "D", opis: "doma" },
        { znak: "G", opis: "u gostima" },
      ]}
    />
    <ol className="prf-nastupi">
      {nastupi.map((n, i) => {
        const ms = n.utakmica.kickoffAtUtcMs;
        const sadrzaj = (
          <>
            <span className="prf-nastup__dan">{ms != null ? formatDatum(ms) : "–"}</span>
            <Protivnik n={n} />
            <span className="prf-nastup__ishod">
              {n.ishod && <Pilula ishod={n.ishod} className="natj-pilula--mala" />}
              <Rezultat n={n} />
            </span>
            <span className="prf-nastup__min">
              {n.minute == null ? (
                <span title="HNS ne vodi minute" aria-label="minute nisu vođene">
                  –
                </span>
              ) : (
                <>
                  {n.minute}
                  <span aria-hidden>&prime;</span>
                  <span className="sr"> {pluralForm(n.minute, MINUTA)}</span>
                </>
              )}
            </span>
            <span className="prf-nastup__dog">
              {n.golovi > 0 && (
                <span className="prf-nastup__gol">
                  <Lopta className="ikona ikona--mala" />
                  {n.golovi > 1 && <b aria-hidden>×{n.golovi}</b>}
                  <span className="sr">
                    {n.golovi} {pluralForm(n.golovi, GOL)}
                  </span>
                </span>
              )}
              {n.zuti && (
                <>
                  <Karton boja="zuti" />
                  <span className="sr">žuti karton</span>
                </>
              )}
              {n.crveni && (
                <>
                  <Karton boja="crveni" />
                  <span className="sr">crveni karton</span>
                </>
              )}
            </span>
          </>
        );

        return (
          <li key={n.utakmica.id ?? i}>
            {n.putanja ? (
              <Link href={n.putanja} className="prf-nastup" prefetch={false}>
                {sadrzaj}
              </Link>
            ) : (
              <div className="prf-nastup">{sadrzaj}</div>
            )}
          </li>
        );
      })}
    </ol>
    </>
  );
}

function Ranije({ blokovi }: { blokovi: BlokNatjecanja[] }) {
  return (
    <section className="prf-ranije" aria-labelledby="ranije-naslov">
      <div className="omot">
        <Nastupi otvoren={false} broj={blokovi.length} naslov={<span id="ranije-naslov">Ranije sezone</span>} vrsta="natjecanja">
          <table className="prf-ranije__tablica">
            <caption className="sr">Nastupi u ranijim sezonama, po natjecanju</caption>
            <thead>
              <tr>
                <th scope="col">Natjecanje</th>
                <th scope="col" className="prf-ranije__br">
                  <abbr title="Nastupi">Nast.</abbr>
                </th>
                <th scope="col" className="prf-ranije__br prf-ranije__siroko">
                  <abbr title="Minute">Min</abbr>
                </th>
                <th scope="col" className="prf-ranije__br">
                  <abbr title="Golovi">Gol</abbr>
                </th>
                <th scope="col" className="prf-ranije__br prf-ranije__siroko">
                  <span className="karton karton--zuti" aria-hidden />
                  <span className="sr">Žuti kartoni</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {blokovi.map((b) => (
                <tr key={b.natjecanje.id}>
                  <th scope="row">
                    <Link href={b.putanja} prefetch={false} className="prf-ranije__veza">
                      <NazivBloka b={b} />
                    </Link>
                    <span className="prf-ranije__sezona">{b.sezona ?? ""}</span>
                  </th>
                  <td className="prf-ranije__br">{b.brojke.nastupi}</td>
                  <td className="prf-ranije__br prf-ranije__siroko">{b.brojke.minute ?? "–"}</td>
                  <td className="prf-ranije__br">{b.brojke.golovi}</td>
                  <td className="prf-ranije__br prf-ranije__siroko">{b.brojke.zuti}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Nastupi>
      </div>
    </section>
  );
}

export default function Igrac({ igrac, podaci, jsonLd }: { igrac: OsobaIgraca; podaci: PodaciIgraca; jsonLd: object[] }) {
  const { profil, fotka, broj, pozicija, kapetan, kadar } = podaci;
  const { ime, prezime } = razdvojiIme(igrac.ime);
  const prvi = profil.blokovi[0] ?? null;
  // sidro: liga seniora po nazivu, ostalo po kategoriji, kup kao "Kup"; kad se natpisi
  // ponove (dvije lige pionira), naziv lige
  const kratko = (b: BlokNatjecanja) =>
    b.seniori ? (b.kup ? "Kup" : b.naziv) : b.kup ? `Kup · ${b.kategorija}` : b.kategorija;
  const sidra = profil.blokovi.map((b) => ({
    id: `natjecanje-${b.natjecanje.id}`,
    naziv: profil.blokovi.filter((d) => kratko(d) === kratko(b)).length > 1 ? b.naziv : kratko(b),
  }));
  const uloga = [pozicija, kapetan ? "Kapetan" : null].filter(Boolean).join(" · ");

  return (
    <article className="prf">
      {jsonLd.map((node, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }} />
      ))}

      <header className={`natj-heroj prf-heroj${fotka ? " prf-heroj--foto" : ""}`}>
        <div className="omot prf-heroj__omot">
          <div className="prf-heroj__glavno">
            <Mrvice
              className="prf-heroj__mrvice"
              stavke={[
                { naziv: "Početna", href: "/" },
                { naziv: "Momčad", href: "/momcad" },
                { naziv: kadar.naziv, href: kadar.putanja },
                { naziv: `${ime} ${prezime}` },
              ]}
            />
            <h1 className="prf-ime">
              <span className="prf-ime__ime">{ime}</span> <span className="prf-ime__prezime">{prezime}</span>
            </h1>
            {(uloga || broj != null) && (
              <p className="prf-heroj__uloga">
                {broj != null && (
                  <span className="prf-heroj__broj">
                    <span className="sr">Broj </span>
                    {broj}
                  </span>
                )}
                {uloga && <span>{uloga}</span>}
              </p>
            )}
            {prvi ? (
              <div className="prf-heroj__brojke">
                <p className="prf-heroj__natjecanje">
                  <NazivBloka b={prvi} />
                  {prvi.sezona && <span>{prvi.sezona}</span>}
                </p>
                <Brojke brojke={prvi.brojke} varijanta="heroj" />
              </div>
            ) : (
              <p className="prf-heroj__bez">
                {profil.prethodne.length > 0
                  ? "U aktivnoj sezoni nema nastupa za Vrapče."
                  : "Nema zabilježenih nastupa za Vrapče u HNS-u."}
              </p>
            )}
          </div>
          <Okvir ime={igrac.ime} fotka={fotka} broj={broj} />
        </div>
      </header>

      {sidra.length > 1 && <TrakaSidara sidra={sidra} oznaka="Natjecanja igrača" className="prf-sidra" />}

      <div className="prf-blokovi">
        {profil.blokovi.map((b, i) => (
          <Blok key={b.natjecanje.id} b={b} otvoren={i === 0} brojke={i > 0} />
        ))}
      </div>

      {profil.prethodne.length > 0 && <Ranije blokovi={profil.prethodne} />}
    </article>
  );
}
