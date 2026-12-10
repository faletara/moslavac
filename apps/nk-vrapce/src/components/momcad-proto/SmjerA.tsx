import Image from "next/image";
import Link from "next/link";
import { RasporedKadra } from "@/components/momcad/Kadar";
import { pluralForm } from "@/lib/helpers/plural";
import { dvoznamenkasto, IGRAC, igraciKadra, inicijali, izvorFotke, najcescaLiga, oznakaSezoneKadra, SIZES, type Igrac } from "./model";
import Prekidaci from "./Prekidaci";
import type { PropsSmjera } from "./ProtoMomcad";
import { KategorijeProto, MrviceKadra, nazivGrupe, slugGrupe, Vrijednost } from "./Zajednicko";
import "./smjer-a.css";

/**
 * Smjer A, "Brugge zid": vjerna kopija Club Brugge stranice Players.
 * Noćnoplava stranica, iza svakog igrača zid od kose verzal riječi (Bruggeov
 * "NO SWEAT NO GLORY", ovdje VRAPČE 1938), ispod fotke znak od velikog broja i
 * imena u dva retka, a na prijelaz kartica se okrene na brojke i "Profil
 * igrača". Filtar po liniji u Bruggeovim podcrtanim tabovima (UI SDK).
 */

const ZID = ["VRAPČE", "OD 1938.", "VRAPČE", "ZAGREB", "VRAPČE", "OD 1938."];

function Zid({ className }: { className: string }) {
  return (
    <span className={className} aria-hidden>
      {ZID.map((r, i) => (
        <span key={i}>
          {r} {r} {r}
        </span>
      ))}
    </span>
  );
}

function Kartica({ c, i }: { c: Igrac; i: number }) {
  const izvor = izvorFotke(c.fotka);
  const b = c.brojke?.liga ? c.brojke : null;
  const sadrzaj = (
    <>
      <div className="pa-k__foto" data-izvor={izvor ?? "nema"}>
        <Zid className="pa-k__zid" />
        {c.fotka ? (
          <span className="pa-k__okvir">
            <Image src={c.fotka} alt="" fill sizes={SIZES.a} className="pa-k__slika" fetchPriority={i < 4 ? "auto" : "low"} />
          </span>
        ) : (
          <span className="pa-k__znak" aria-hidden>
            {c.broj != null ? c.broj : inicijali(c)}
          </span>
        )}
        {c.kapetan && (
          <span className="pa-k__kap">
            <span aria-hidden>C</span>
            <span className="sr">Kapetan</span>
          </span>
        )}
        <div className="pa-k__poledina">
          <dl className="pa-k__brojke">
            <div>
              <dd>
                <Vrijednost v={b?.nastupi ?? null} />
              </dd>
              <dt>Nastupi</dt>
            </div>
            <div>
              <dd>
                <Vrijednost v={b?.golovi ?? null} />
              </dd>
              <dt>Golovi</dt>
            </div>
            <div>
              <dd>
                <Vrijednost v={b?.minute ?? null} />
              </dd>
              <dt>Minute</dt>
            </div>
            <div>
              <dd>{c.pozicija ?? "Igrač"}</dd>
              <dt>Pozicija</dt>
            </div>
          </dl>
          {c.putanja && (
            <span className="pa-k__gumb">
              Profil igrača <span aria-hidden>›</span>
            </span>
          )}
        </div>
      </div>
      <div className="pa-k__potpis">
        <span className={`pa-k__broj${c.broj == null ? " pa-k__broj--nema" : ""}`}>
          {c.broj != null ? (
            <>
              <span className="sr">Broj </span>
              {dvoznamenkasto(c.broj)}
            </>
          ) : (
            <Image src="/grb-336.webp" alt="" width={56} height={57} className="pa-k__grb" />
          )}
        </span>
        <h3 className="pa-k__ime">
          <span>{c.ime}</span> <b>{c.prezime}</b>
        </h3>
      </div>
      <p className="pa-k__crta" aria-hidden>
        <span>
          <b>{b?.nastupi ?? "–"}</b> nast.
        </span>
        <span>
          <b>{b?.golovi ?? "–"}</b> gol.
        </span>
        <span>
          <b>{b?.minute?.toLocaleString("hr") ?? "–"}</b> min.
        </span>
      </p>
    </>
  );

  return (
    <li className="pa-k" style={{ "--i": i } as React.CSSProperties}>
      {c.putanja ? (
        <Link href={c.putanja} className="pa-k__veza" prefetch={false}>
          {sadrzaj}
        </Link>
      ) : (
        <article className="pa-k__veza">{sadrzaj}</article>
      )}
    </li>
  );
}

export default function SmjerA({ smjer, podaci, kategorije }: PropsSmjera) {
  const { kategorija, grupe, odigrano } = podaci;
  const igraci = igraciKadra(grupe);
  const broj = igraci.length;
  const oznakaS = oznakaSezoneKadra(podaci);
  const liga = najcescaLiga(igraci);
  let i = 0;

  return (
    <article className="pa">
      <header className="pa-heroj">
        <Zid className="pa-heroj__zid" />
        <div className="omot pa-heroj__omot">
          <MrviceKadra kategorija={kategorija} />
          <div className="pa-heroj__red">
            <h1 className="pa-heroj__naslov">
              <span className="pa-heroj__nad">Momčad{oznakaS ? ` ${oznakaS}` : ""}</span>
              <span className="pa-heroj__kat">{kategorija.naziv}</span>
            </h1>
            {broj > 0 && (
              <p className="pa-heroj__broj">
                <b>{dvoznamenkasto(broj)}</b>
                <span>
                  {pluralForm(broj, IGRAC)}
                  {liga && <small>{liga}</small>}
                </span>
              </p>
            )}
          </div>
        </div>
      </header>

      <KategorijeProto smjer={smjer} kategorije={kategorije} aktivna={kategorija.slug} />

      <section className="pa-kadar" aria-label={`Kadar, ${kategorija.naziv}`}>
        <div className="omot">
          {broj === 0 ? (
            <div className="pa-prazno">
              <Zid className="pa-k__zid" />
              <span className="pa-prazno__znak" aria-hidden>
                00
              </span>
              <div className="pa-prazno__tekst">
                <p className="pa-prazno__naslov">Kadar se slaže iz postava odigranih utakmica.</p>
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
              className="pa-filtar"
              trakaClassName="pa-filtar__traka"
              prekidaci={
                grupe.length > 1
                  ? [
                      {
                        ime: "grupa",
                        oznaka: "Linija",
                        zadano: "sve",
                        opcije: [{ v: "sve", n: "Svi igrači" }, ...grupe.map((g) => ({ v: slugGrupe(g.naziv), n: nazivGrupe(g.naziv) }))],
                      },
                    ]
                  : []
              }
            >
              {grupe.map((g) => (
                <section key={g.naziv} className="pa-grupa" data-grupa={slugGrupe(g.naziv)} aria-labelledby={`pa-${slugGrupe(g.naziv)}`}>
                  <h2 id={`pa-${slugGrupe(g.naziv)}`} className="pa-grupa__naslov">
                    {nazivGrupe(g.naziv)}
                    <span className="pa-grupa__broj">{dvoznamenkasto(g.clanovi.length)}</span>
                  </h2>
                  <ol className="pa-mreza">
                    {g.clanovi.map((c) => (
                      <Kartica key={c.kljuc} c={{ ...c, grupa: g.naziv }} i={i++} />
                    ))}
                  </ol>
                </section>
              ))}
            </Prekidaci>
          )}
        </div>
      </section>

      <RasporedKadra podaci={podaci} />
    </article>
  );
}
