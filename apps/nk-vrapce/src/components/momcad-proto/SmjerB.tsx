import Image from "next/image";
import Link from "next/link";
import { RasporedKadra } from "@/components/momcad/Kadar";
import { pluralForm } from "@/lib/helpers/plural";
import {
  dvoznamenkasto,
  IGRAC,
  igraciKadra,
  inicijali,
  izvorFotke,
  lideri,
  najcescaLiga,
  oznakaSezoneKadra,
  SIZES,
  type Brojka,
  type Igrac,
} from "./model";
import type { PropsSmjera } from "./ProtoMomcad";
import { KategorijeProto, MrviceKadra, nazivGrupe, slugGrupe } from "./Zajednicko";
import "./smjer-b.css";

/**
 * Smjer B, "Athletic urednički": vjerna kopija Athletic Club stranice Squad.
 * Papirnata stranica, golema blijeda riječ linije kao naslov (Athleticov sivi
 * "GOALKEEPERS"), istaknuti igrač linije s prezimenom preko fotke i bojom
 * kluba kao blokom iza portreta (Athleticov crveni pravokutnik, ovdje
 * zlatni), a ostali u gustoj mreži. Sve fotke prolaze kroz isti duotone
 * (tinta, kraljevska, papir) s rasterom tiska, pa obrađeni CMS portreti i
 * sirove HNS fotke izgledaju kao jedan set; na prijelaz fotka dobije boju.
 */

function Duotone() {
  return (
    <svg width="0" height="0" aria-hidden focusable="false" style={{ position: "absolute" }}>
      <filter id="pb-duo" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.043 0.17 0.957" />
          <feFuncG type="table" tableValues="0.071 0.25 0.953" />
          <feFuncB type="table" tableValues="0.188 0.5 0.933" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

function Fotka({ c, sizes, prioritet = false }: { c: Igrac; sizes: string; prioritet?: boolean }) {
  return (
    <span className="pb-foto" data-izvor={izvorFotke(c.fotka) ?? "nema"}>
      {c.fotka ? (
        <Image src={c.fotka} alt="" fill sizes={sizes} className="pb-foto__slika" fetchPriority={prioritet ? "high" : "low"} priority={prioritet} />
      ) : (
        <span className="pb-foto__bez" aria-hidden>
          <span>{c.broj ?? inicijali(c)}</span>
        </span>
      )}
    </span>
  );
}

function Statistika({ c }: { c: Igrac }) {
  const b = c.brojke?.liga ? c.brojke : null;

  if (!b) return <span className="pb-stat pb-stat--nema">Bez nastupa u ligi</span>;

  return (
    <span className="pb-stat">
      {b.nastupi} <abbr title="nastupa">nas</abbr> · {b.golovi} <abbr title="golova">gol</abbr>
      {b.minute != null && (
        <>
          {" "}
          · {b.minute.toLocaleString("hr")} <abbr title="minuta">min</abbr>
        </>
      )}
    </span>
  );
}

function Omot({ c, className, children }: { c: Igrac; className: string; children: React.ReactNode }) {
  return c.putanja ? (
    <Link href={c.putanja} className={className} prefetch={false}>
      {children}
    </Link>
  ) : (
    <article className={className}>{children}</article>
  );
}

/** Istaknuti igrač linije: Athleticov heroj vrtuljka, ali statičan i u mreži. */
function Istaknuti({ c, i }: { c: Igrac; i: number }) {
  return (
    <li className="pb-ist" style={{ "--i": i } as React.CSSProperties}>
      <Omot c={c} className="pb-ist__veza">
        <span className="pb-ist__blok" aria-hidden />
        <Fotka c={c} sizes={SIZES.bVelika} />
        {c.broj != null && (
          <span className="pb-ist__broj">
            <span className="sr">Broj </span>
            {c.broj}
          </span>
        )}
        <span className="pb-ist__tekst">
          {c.kapetan && <span className="pb-oznaka">Kapetan</span>}
          <h3 className="pb-ist__ime">
            <span>{c.ime}</span> <b>{c.prezime}</b>
          </h3>
          <Statistika c={c} />
          {c.putanja && (
            <span className="pb-ist__gumb">
              Profil igrača <span aria-hidden>→</span>
            </span>
          )}
        </span>
      </Omot>
    </li>
  );
}

function Plocica({ c, i }: { c: Igrac; i: number }) {
  return (
    <li className="pb-p" style={{ "--i": i } as React.CSSProperties}>
      <Omot c={c} className="pb-p__veza">
        <span className="pb-p__slika">
          <Fotka c={c} sizes={SIZES.bMala} />
          {c.broj != null && (
            <span className="pb-p__broj">
              <span className="sr">Broj </span>
              {dvoznamenkasto(c.broj)}
            </span>
          )}
          {c.kapetan && <span className="pb-oznaka pb-p__kap">Kapetan</span>}
        </span>
        <h3 className="pb-p__ime">
          <span>{c.ime}</span> <b>{c.prezime}</b>
        </h3>
        <Statistika c={c} />
      </Omot>
    </li>
  );
}

const LIDERI: { b: Brojka; naziv: string }[] = [
  { b: "nastupi", naziv: "Nastupi" },
  { b: "golovi", naziv: "Golovi" },
  { b: "minute", naziv: "Minute" },
];

function Lideri({ igraci }: { igraci: Igrac[] }) {
  const stupci = LIDERI.map((l) => ({ ...l, popis: lideri(igraci, l.b) })).filter((l) => l.popis.length > 0);

  if (stupci.length === 0) return null;

  return (
    <section className="pb-lideri" aria-labelledby="pb-lideri">
      <h2 id="pb-lideri" className="sr">
        Najviše nastupa, golova i minuta
      </h2>
      {stupci.map((s) => (
        <div key={s.b} className="pb-lideri__stupac">
          <h3 className="pb-lideri__naslov">{s.naziv}</h3>
          <ol>
            {s.popis.map(({ c, v }, r) => (
              <li key={c.kljuc}>
                <Omot c={c} className="pb-lider">
                  <span className="pb-lider__mjesto" aria-hidden>
                    {r + 1}
                  </span>
                  <span className="pb-lider__lice">
                    <Fotka c={c} sizes="56px" />
                  </span>
                  <span className="pb-lider__ime">
                    {c.ime} <b>{c.prezime}</b>
                  </span>
                  <span className="pb-lider__v">{v.toLocaleString("hr")}</span>
                </Omot>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

export default function SmjerB({ smjer, podaci, kategorije }: PropsSmjera) {
  const { kategorija, grupe, odigrano } = podaci;
  const igraci = igraciKadra(grupe);
  const broj = igraci.length;
  const oznakaS = oznakaSezoneKadra(podaci);
  const liga = najcescaLiga(igraci);
  const naslovni = igraci.find((c) => c.kapetan && c.fotka) ?? lideri(igraci, "nastupi", 1)[0]?.c ?? igraci[0] ?? null;
  let i = 0;

  return (
    <article className="pb">
      <Duotone />
      <header className="pb-heroj">
        <div className="omot pb-heroj__omot">
          <div className="pb-heroj__tekst">
            <MrviceKadra kategorija={kategorija} className="pb-mrvice" />
            <p className="pb-heroj__nad">
              <span>Momčad</span>
              {oznakaS && <span>{oznakaS}</span>}
              {liga && <span>{liga}</span>}
            </p>
            <h1 className="pb-heroj__naslov">
              <span className="sr">Momčad, </span>
              {kategorija.naziv}
            </h1>
            {broj > 0 && (
              <p className="pb-heroj__broj">
                <b>{broj}</b> {pluralForm(broj, IGRAC)}
              </p>
            )}
          </div>
          {naslovni && (
            <figure className="pb-heroj__lice">
              <span className="pb-heroj__blok" aria-hidden />
              <Fotka c={naslovni} sizes={SIZES.bVelika} prioritet />
              <figcaption className="pb-heroj__potpis">
                {naslovni.broj != null && <span className="pb-heroj__dres">{naslovni.broj}</span>}
                <span>
                  {naslovni.kapetan && <span className="pb-oznaka">Kapetan</span>}
                  <span className="pb-heroj__ime">
                    {naslovni.ime} <b>{naslovni.prezime}</b>
                  </span>
                </span>
              </figcaption>
            </figure>
          )}
        </div>
        {broj > 0 && (
          <div className="omot">
            <Lideri igraci={igraci} />
          </div>
        )}
      </header>

      <div className="pb-trake">
        <KategorijeProto smjer={smjer} kategorije={kategorije} aktivna={kategorija.slug} />
      </div>

      <section className="pb-kadar" aria-label={`Kadar, ${kategorija.naziv}`}>
        {broj === 0 ? (
          <div className="omot">
            <div className="pb-prazno">
              <p className="pb-prazno__rijec" aria-hidden>
                Kadar
              </p>
              <div className="pb-prazno__tekst">
                <span className="pb-prazno__broj">00</span>
                <p className="pb-prazno__naslov">Kadar se slaže iz postava odigranih utakmica.</p>
                <p>
                  {odigrano
                    ? "HNS za ovu kategoriju nije objavio postave odigranih utakmica."
                    : oznakaS
                      ? `${oznakaS}: kategorija nema odigranu utakmicu.`
                      : "Kategorija nema odigranu utakmicu."}
                </p>
              </div>
            </div>
          </div>
        ) : (
          grupe.map((g, gi) => {
            const clanovi = g.clanovi.map((c) => ({ ...c, grupa: g.naziv }));
            const [prvi, ...ostali] = clanovi;

            return (
              <section key={g.naziv} className="pb-grupa" aria-labelledby={`pb-${slugGrupe(g.naziv)}`}>
                <div className="omot">
                  <header className="pb-grupa__glava">
                    <span className="pb-grupa__rbr" aria-hidden>
                      {dvoznamenkasto(gi + 1)}
                    </span>
                    <h2 id={`pb-${slugGrupe(g.naziv)}`} className="pb-grupa__naslov">
                      {nazivGrupe(g.naziv)}
                    </h2>
                    <span className="pb-grupa__broj">
                      {clanovi.length} {pluralForm(clanovi.length, IGRAC)}
                    </span>
                  </header>
                  <ol className="pb-mreza">
                    <Istaknuti c={prvi} i={i++} />
                    {ostali.map((c) => (
                      <Plocica key={c.kljuc} c={c} i={i++} />
                    ))}
                  </ol>
                </div>
              </section>
            );
          })
        )}
      </section>

      <RasporedKadra podaci={podaci} />
    </article>
  );
}
