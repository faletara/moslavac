import Image from "next/image";
import Link from "next/link";
import { RasporedKadra } from "@/components/momcad/Kadar";
import { Toggle } from "@/components/sdk/toggle";
import { pluralForm } from "@/lib/helpers/plural";
import {
  IGRAC,
  igraciKadra,
  inicijali,
  izvorFotke,
  lideri,
  najcescaLiga,
  najvise,
  oznakaSezoneKadra,
  SIZES,
  vrijednost,
  type Brojka,
  type Igrac,
} from "./model";
import Prekidaci from "./Prekidaci";
import type { PropsSmjera } from "./ProtoMomcad";
import { KategorijeProto, MrviceKadra, Vrijednost } from "./Zajednicko";
import "./smjer-c.css";

/**
 * Smjer C, "Album sličica": vjerna kopija Panini sličice (album SP-a i
 * HNL-a). Svaki igrač je sličica s bijelim rubom, grbom, brojem, trakom s
 * imenom i trakama brojki; kapetan je "šljokičasta" sličica sa zlatnom
 * folijom. Igrač bez fotke je prazno mjesto u albumu (iscrtkani okvir s
 * brojem), pa set i s rupama izgleda kao album. UI SDK: prekidač Sličice ili
 * Popis, poredak po broju, nastupima, golovima ili minutama (CSS `order`,
 * bez ponovnog crtanja), i Toggle koji okrene sličicu na poleđinu s brojkama.
 */

const POREDAK: { v: string; n: string }[] = [
  { v: "broj", n: "Broj" },
  { v: "nastupi", n: "Nastupi" },
  { v: "golovi", n: "Golovi" },
  { v: "minute", n: "Minute" },
];

function rangovi(igraci: Igrac[]): Map<string, Record<string, number>> {
  const r = new Map<string, Record<string, number>>(igraci.map((c) => [c.kljuc, {}]));
  const poBroju = [...igraci].sort((a, b) => (a.broj ?? 999) - (b.broj ?? 999) || a.prezime.localeCompare(b.prezime, "hr"));

  poBroju.forEach((c, i) => (r.get(c.kljuc)!.broj = i));

  for (const b of ["nastupi", "golovi", "minute"] as Brojka[]) {
    [...igraci]
      .sort((x, y) => (vrijednost(y, b) ?? -1) - (vrijednost(x, b) ?? -1) || x.prezime.localeCompare(y.prezime, "hr"))
      .forEach((c, i) => (r.get(c.kljuc)![b] = i));
  }

  return r;
}

function Traka({ naziv, v, max }: { naziv: string; v: number | null; max: number }) {
  return (
    <div className="pc-bar">
      <dt>{naziv}</dt>
      <dd>
        <span className="pc-bar__crta" aria-hidden style={{ "--p": max > 0 && v ? v / max : 0 } as React.CSSProperties} />
        <span className="pc-bar__v">
          <Vrijednost v={v} />
        </span>
      </dd>
    </div>
  );
}

function Grb() {
  return <Image src="/grb-336.webp" alt="" width={40} height={40} className="pc-s__grb" />;
}

function Slicica({ c, i, max, rang }: { c: Igrac; i: number; max: Record<Brojka, number>; rang: Record<string, number> }) {
  const b = c.brojke?.liga ? c.brojke : null;
  const stil = {
    "--i": i,
    "--o-broj": rang.broj,
    "--o-nastupi": rang.nastupi,
    "--o-golovi": rang.golovi,
    "--o-minute": rang.minute,
  } as React.CSSProperties;
  const ime = `${c.ime} ${c.prezime}`;
  const brojke = (
    <dl className="pc-s__brojke">
      <Traka naziv="Nastupi" v={b?.nastupi ?? null} max={max.nastupi} />
      <Traka naziv="Golovi" v={b?.golovi ?? null} max={max.golovi} />
      <Traka naziv="Minute" v={b?.minute ?? null} max={max.minute} />
    </dl>
  );

  return (
    <li className={`pc-s${c.kapetan ? " pc-s--kapetan" : ""}${c.fotka ? "" : " pc-s--prazno"}`} style={stil}>
      <div className="pc-s__karta">
        <div className="pc-s__lice">
          <div className="pc-s__foto" data-izvor={izvorFotke(c.fotka) ?? "nema"}>
            {c.fotka ? (
              <Image src={c.fotka} alt="" fill sizes={SIZES.c} className="pc-s__slika" fetchPriority={i < 4 ? "auto" : "low"} />
            ) : (
              <span className="pc-s__mjesto" aria-hidden>
                {c.broj ?? inicijali(c)}
              </span>
            )}
            <Grb />
            {c.broj != null && (
              <span className="pc-s__broj">
                <span className="sr">Broj </span>
                {c.broj}
              </span>
            )}
            {c.kapetan && <span className="pc-s__kap">Kapetan</span>}
          </div>
          <div className="pc-s__traka">
            <span className="pc-s__poz">{c.pozicija ?? "Igrač"}</span>
            <h3 className="pc-s__ime">
              {c.putanja ? (
                <Link href={c.putanja} className="pc-s__veza" prefetch={false}>
                  <span>{c.ime}</span> <b>{c.prezime}</b>
                </Link>
              ) : (
                <>
                  <span>{c.ime}</span> <b>{c.prezime}</b>
                </>
              )}
            </h3>
          </div>
          {brojke}
        </div>
        <div className="pc-s__nalicje">
          <p className="pc-s__nal-broj" aria-hidden>
            {c.broj ?? "–"}
          </p>
          <p className="pc-s__nal-ime">
            {c.ime} <b>{c.prezime}</b>
          </p>
          <dl className="pc-s__tablica">
            <div>
              <dt>Liga</dt>
              <dd>{c.brojke?.liga ?? (c.brojke ? "Samo kup" : "–")}</dd>
            </div>
            <div>
              <dt>Nastupi</dt>
              <dd>
                <Vrijednost v={b?.nastupi ?? null} />
              </dd>
            </div>
            <div>
              <dt>Golovi</dt>
              <dd>
                <Vrijednost v={b?.golovi ?? null} />
              </dd>
            </div>
            <div>
              <dt>Minute</dt>
              <dd>
                <Vrijednost v={b?.minute ?? null} />
              </dd>
            </div>
            <div>
              <dt>Linija</dt>
              <dd>{c.grupa}</dd>
            </div>
          </dl>
          {c.putanja && (
            <Link href={c.putanja} className="pc-s__profil" prefetch={false}>
              Profil igrača <span aria-hidden>→</span>
            </Link>
          )}
        </div>
      </div>
      <Toggle className="pc-s__okreni" aria-label={`Okreni sličicu: ${ime}`}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden focusable="false">
          <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Toggle>
    </li>
  );
}

/** Lepeza od tri sličice u heroju: kapetan sprijeda, strijelci iza. */
function Lepeza({ igraci }: { igraci: Igrac[] }) {
  const kapetan = igraci.find((c) => c.kapetan && c.fotka);
  const ostali = lideri(igraci, "nastupi", 6)
    .map((l) => l.c)
    .filter((c) => c.fotka && c !== kapetan)
    .slice(0, kapetan ? 2 : 3);
  const tri = kapetan ? [ostali[0], kapetan, ostali[1]] : ostali;

  if (tri.filter(Boolean).length < 3) return null;

  return (
    <div className="pc-lepeza" aria-hidden>
      {tri.map((c, i) => (
        <div key={c.kljuc} className={`pc-lepeza__s pc-lepeza__s--${i}${c.kapetan ? " pc-s--kapetan" : ""}`}>
          <div className="pc-s__foto" data-izvor={izvorFotke(c.fotka) ?? "nema"}>
            <Image src={c.fotka!} alt="" fill sizes="240px" className="pc-s__slika" priority={i === 1} />
            <Grb />
            {c.broj != null && <span className="pc-s__broj">{c.broj}</span>}
          </div>
          <div className="pc-s__traka">
            <span className="pc-s__poz">{c.pozicija ?? "Igrač"}</span>
            <span className="pc-s__ime">
              <span>{c.ime}</span> <b>{c.prezime}</b>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SmjerC({ smjer, podaci, kategorije }: PropsSmjera) {
  const { kategorija, grupe, odigrano } = podaci;
  const igraci = igraciKadra(grupe);
  const broj = igraci.length;
  const sFotkom = igraci.filter((c) => c.fotka).length;
  const oznakaS = oznakaSezoneKadra(podaci);
  const liga = najcescaLiga(igraci);
  const max = { nastupi: najvise(igraci, "nastupi"), golovi: najvise(igraci, "golovi"), minute: najvise(igraci, "minute") };
  const rang = rangovi(igraci);

  return (
    <article className="pc">
      <header className="pc-heroj">
        <div className="omot pc-heroj__omot">
          <div className="pc-heroj__tekst">
            <MrviceKadra kategorija={kategorija} />
            <p className="pc-heroj__nad">
              <span className="pc-heroj__zig">Album</span>
              {oznakaS && <span className="mono">{oznakaS}</span>}
            </p>
            <h1 className="pc-heroj__naslov">
              <span className="sr">Momčad, </span>
              {kategorija.naziv}
            </h1>
            {broj > 0 && (
              <dl className="pc-heroj__brojke">
                <div>
                  <dt>{pluralForm(broj, IGRAC)}</dt>
                  <dd>{broj}</dd>
                </div>
                <div>
                  <dt>Sličica</dt>
                  <dd>
                    {sFotkom}
                    <small>/{broj}</small>
                  </dd>
                </div>
                {liga && (
                  <div>
                    <dt>Liga</dt>
                    <dd className="pc-heroj__liga">{liga}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
          {broj > 0 && <Lepeza igraci={igraci} />}
        </div>
      </header>

      <KategorijeProto smjer={smjer} kategorije={kategorije} aktivna={kategorija.slug} />

      <section className="pc-kadar" aria-label={`Kadar, ${kategorija.naziv}`}>
        <div className="omot">
          {broj === 0 ? (
            <div className="pc-prazno">
              <ol className="pc-prazno__mjesta" aria-hidden>
                {Array.from({ length: 8 }, (_, n) => (
                  <li key={n}>
                    <span>{n + 1}</span>
                  </li>
                ))}
              </ol>
              <div className="pc-prazno__poruka">
                <p className="pc-prazno__naslov">Kadar se slaže iz postava odigranih utakmica.</p>
                <p>
                  {odigrano
                    ? "HNS za ovu kategoriju nije objavio postave odigranih utakmica."
                    : oznakaS
                      ? `${oznakaS}: kategorija nema odigranu utakmicu.`
                      : "Kategorija nema odigranu utakmicu."}
                </p>
              </div>
            </div>
          ) : (
            <Prekidaci
              className="pc-album"
              trakaClassName="pc-album__traka"
              prekidaci={[
                {
                  ime: "prikaz",
                  oznaka: "Prikaz",
                  zadano: "slicice",
                  opcije: [
                    { v: "slicice", n: "Sličice" },
                    { v: "popis", n: "Popis" },
                  ],
                },
                { ime: "redoslijed", oznaka: "Poredaj po", zadano: "broj", opcije: POREDAK },
              ]}
            >
              <ol className="pc-mreza">
                {igraci.map((c, i) => (
                  <Slicica key={c.kljuc} c={c} i={i} max={max} rang={rang.get(c.kljuc)!} />
                ))}
              </ol>
            </Prekidaci>
          )}
        </div>
      </section>

      <RasporedKadra podaci={podaci} />
    </article>
  );
}
