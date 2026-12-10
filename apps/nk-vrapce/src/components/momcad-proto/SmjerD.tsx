import "@/components/natjecanje/natjecanje.css";
import { HerojKadra, Prazno, RasporedKadra } from "@/components/momcad/Kadar";
import KarticaIgraca from "@/components/zajednicko/KarticaIgraca";
import type { ClanKadra } from "@/lib/kadar";
import { izvorFotke, najcescaLiga, oznakaSezoneKadra } from "./model";
import type { PropsSmjera } from "./ProtoMomcad";
import { KategorijeProto, slugGrupe } from "./Zajednicko";
import "./smjer-d.css";

/**
 * Smjer D, "kao početna": heroj i trake kao na natjecanju i utakmicama, a
 * kadar je sekcija Momčad s početne (kraljevska plava s dubinom) u kojoj su
 * kartice s početne poslagane u mrežu po linijama. Kartica dobiva samo jedan
 * tihi red brojki lige u plavom bloku.
 */

function Brojke({ c }: { c: ClanKadra }) {
  const b = c.brojke?.liga ? c.brojke : null;

  if (!b) return null;

  const dijelovi: [number, string, string][] = [
    [b.nastupi, "nast.", "nastupa"],
    [b.golovi, "gol.", "golova"],
    ...(b.minute != null ? [[b.minute, "min.", "minuta"] as [number, string, string]] : []),
  ];

  return (
    <p className="igrac__brojke">
      {dijelovi.map(([v, kratko, puno], i) => (
        <span key={puno}>
          {v.toLocaleString("hr")} <span aria-hidden>{kratko}</span>
          <span className="sr">{` ${puno}${i < dijelovi.length - 1 ? "," : ""}`}</span>
        </span>
      ))}
    </p>
  );
}

export default function SmjerD({ smjer, podaci, kategorije }: PropsSmjera) {
  const { kategorija, grupe, odigrano } = podaci;
  const broj = grupe.reduce((s, g) => s + g.clanovi.length, 0);
  const oznakaS = oznakaSezoneKadra(podaci);
  const liga = najcescaLiga(grupe.flatMap((g) => g.clanovi));

  return (
    <article className="pd">
      <HerojKadra podaci={podaci} />

      <KategorijeProto smjer={smjer} kategorije={kategorije} aktivna={kategorija.slug} />

      <section className="momcad pd-kadar" aria-label={`Kadar, ${kategorija.naziv}`}>
        <div className="omot">
          {broj === 0 ? (
            <Prazno znak={odigrano ? "?" : "0"}>
              {odigrano ? (
                <p>HNS za ovu kategoriju nije objavio postave odigranih utakmica.</p>
              ) : (
                <>
                  <p className="kdr-prazno__naslov">Kadar se slaže iz postava odigranih utakmica.</p>
                  <p>{oznakaS ? `${oznakaS}: kategorija nema odigranu utakmicu.` : "Kategorija nema odigranu utakmicu."}</p>
                </>
              )}
            </Prazno>
          ) : (
            <>
              {liga && (
                <p className="kdr-kadar__liga">
                  Nastupi, golovi i minute: <b>{liga}</b>
                  {oznakaS && <span>{oznakaS}</span>}
                </p>
              )}
              {grupe.map((g) => (
                <section key={g.naziv} className="pd-grupa" aria-labelledby={`pd-${slugGrupe(g.naziv)}`}>
                  <h2 id={`pd-${slugGrupe(g.naziv)}`} className="glava__naslov pd-grupa__naslov">
                    {g.naziv}
                  </h2>
                  <ol className="pd-mreza">
                    {g.clanovi.map((c) => (
                      <li key={c.kljuc} className="pd-mreza__stavka">
                        <KarticaIgraca
                          igrac={c}
                          izvorFotke={izvorFotke(c.fotka)}
                          sizes="(min-width: 1024px) 330px, (min-width: 760px) 30vw, 46vw"
                          dodatak={<Brojke c={c} />}
                        />
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </>
          )}
        </div>
      </section>

      <RasporedKadra podaci={podaci} />
    </article>
  );
}
