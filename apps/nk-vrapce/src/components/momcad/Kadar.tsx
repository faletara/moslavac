import Image from "next/image";
import Link from "next/link";
import Crest from "@/components/home/Crest";
import "@/components/natjecanje/natjecanje.css";
import { Pilula } from "@/components/natjecanje/Sekcije";
import { LegendaForme } from "@/components/zajednicko/Forma";
import Mrvice from "@/components/zajednicko/Mrvice";
import TaboviKategorija from "@/components/zajednicko/TaboviKategorija";
import {
  dodatakRezultata,
  formatDanKratko,
  formatKickoff,
  formatRound,
  imaSatnicu,
  shortTeamName,
} from "@/lib/format";
import { pluralForm } from "@/lib/helpers/plural";
import { calledOffLabel, isFinished } from "@/lib/hns/matchStatus";
import { putanjaKadra, type ClanKadra, type KategorijaKadra } from "@/lib/kadar";
import { jeKup, nasIshod, nazivNatjecanja, putanjaNatjecanja } from "@/lib/natjecanje";
import { putanjaRasporeda } from "@/lib/raspored";
import { oznakaSezone } from "@/lib/sezona";
import type { PodaciKadra } from "@/lib/stranicaMomcadi";
import { putanjaUtakmice } from "@/lib/utakmica";
import type { Match } from "@/types/hns";
import "./kadar.css";
import Dodatak from "@/components/zajednicko/Dodatak";

const IGRAC = { one: "igrač", few: "igrača", many: "igrača" };

/** Sticky birač kategorija, isti kao na Utakmicama; svaka kategorija je svoja stranica. */
function Kategorije({ kategorije, aktivna }: { kategorije: KategorijaKadra[]; aktivna: string }) {
  if (kategorije.length < 2) return null;

  return (
    <TaboviKategorija
      aktivna={aktivna}
      stavke={kategorije.map((k) => ({ kljuc: k.slug, naziv: k.naziv, href: putanjaKadra(k) }))}
    />
  );
}

function Brojka({ naziv, kratko, vrijednost }: { naziv: string; kratko: string; vrijednost: number | null }) {
  return (
    <div className={`kdr-brojka${vrijednost == null ? " kdr-brojka--nema" : ""}`}>
      <dt>
        <span className="kdr-brojka__puno">{naziv}</span>
        {/* uska kartica na mobitelu: kratica, puni naziv ostaje čitaču ekrana */}
        <span className="kdr-brojka__kratko" aria-hidden>
          {kratko}
        </span>
      </dt>
      <dd>
        {vrijednost?.toLocaleString("hr") ?? (
          <>
            <span aria-hidden>–</span>
            <span className="sr">nije poznato</span>
          </>
        )}
      </dd>
    </div>
  );
}

/**
 * Kartica St. Paulija: ime gore lijevo, broj gore desno, fotka ili inicijali,
 * tri brojke lige; cijela kartica vodi na profil. Kad je liga igrača drukčija od lige kategorije
 * (druga liga godišta, samo kup), kartica je imenuje.
 */
function Kartica({ c, liga }: { c: ClanKadra; liga: string | null }) {
  const inicijali = `${c.ime.charAt(0)}${c.prezime.charAt(0)}`.toLocaleUpperCase("hr");
  const b = c.brojke?.liga ? c.brojke : null;
  const svoja = c.brojke && c.brojke.liga !== liga ? (c.brojke.liga ?? "Samo kup") : null;
  const sadrzaj = (
    <>
      <div className="kdr-kartica__vrh">
        <h3 className="kdr-kartica__ime">
          <span>{c.ime}</span> <b>{c.prezime}</b>
        </h3>
        {/* pozicija je naslov skupine u kojoj kartica stoji, pa se na kartici ne ponavlja */}
        {c.broj != null && (
          <p className="kdr-kartica__broj">
            <b>
              <span className="sr">Broj </span>
              {c.broj}
            </b>
          </p>
        )}
      </div>
      <div className={`kdr-kartica__foto${c.fotka ? "" : " kdr-kartica__foto--bez"}`}>
        {c.fotka ? (
          // fotke nisu LCP (to je heroj); bez niskog prioriteta Lighthouse ih broji u LCP
          <Image src={c.fotka} alt="" fill sizes="(min-width: 1440px) 300px, (min-width: 1024px) 22vw, (min-width: 760px) 30vw, 46vw" fetchPriority="low" />
        ) : (
          <>
            <Image src="/grb-336.webp" alt="" width={336} height={340} className="kdr-kartica__grb" />
            <span className="kdr-kartica__inicijali" aria-hidden>
              {inicijali}
            </span>
          </>
        )}
        {c.kapetan && <span className="naljepnica naljepnica--zlato kdr-kartica__kap">Kapetan</span>}
      </div>
      {svoja && <p className="kdr-kartica__liga">{svoja}</p>}
      <dl className="kdr-kartica__brojke">
        <Brojka naziv="Nastupi" kratko="Nast." vrijednost={b?.nastupi ?? null} />
        <Brojka naziv="Golovi" kratko="Gol." vrijednost={b?.golovi ?? null} />
        <Brojka naziv="Minute" kratko="Min." vrijednost={b?.minute ?? null} />
      </dl>
    </>
  );

  return (
    <li className="kdr-mreza__stavka">
      {c.putanja ? (
        <Link href={c.putanja} className="kdr-kartica" prefetch={false}>
          {sadrzaj}
        </Link>
      ) : (
        <article className="kdr-kartica">{sadrzaj}</article>
      )}
    </li>
  );
}

/** Liga po kojoj kartice broje: ona koju ima najviše igrača kategorije. */
function najcescaLiga(clanovi: ClanKadra[]): string | null {
  const broj = new Map<string, number>();

  for (const c of clanovi) if (c.brojke?.liga) broj.set(c.brojke.liga, (broj.get(c.brojke.liga) ?? 0) + 1);

  return [...broj].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export function Prazno({ znak, children }: { znak: string; children: React.ReactNode }) {
  return (
    <div className="kdr-prazno">
      <span className="kdr-prazno__znak" aria-hidden>
        {znak}
      </span>
      <div className="kdr-prazno__tekst">{children}</div>
    </div>
  );
}

function Utakmica({ m, oznaka, ourTeamId }: { m: Match; oznaka: string; ourTeamId: number }) {
  const ms = m.kickoffAtUtcMs;
  const { home, away } = m.score;
  const igrano = isFinished(m) && home.current != null && away.current != null;
  const dodatak = igrano ? dodatakRezultata(m.score) : null;
  const ishod = nasIshod(m, ourTeamId);
  const otkazano = calledOffLabel(m);
  const kolo = formatRound(m.round);
  const tim = (t: Match["homeTeam"]) => (
    <span className={`kdr-utakmica__tim${t?.id === ourTeamId ? " mi" : ""}`}>
      <Crest team={t} ourTeamId={ourTeamId} size={44} className="kdr-utakmica__grb" />
      <span>{t ? (t.id === ourTeamId ? "Vrapče" : shortTeamName(t.name)) : "?"}</span>
    </span>
  );

  return (
    <Link href={putanjaUtakmice(m)} className="kdr-utakmica" prefetch={false}>
      <span className="kdr-utakmica__oznaka">{oznaka}</span>
      <span className="kdr-utakmica__meta">
        {[m.competition ? nazivNatjecanja(m.competition).naziv : null, kolo].filter(Boolean).join(" · ")}
      </span>
      <span className="kdr-utakmica__par">
        {tim(m.homeTeam)}
        <span className={`kdr-utakmica__rez${igrano ? "" : " kdr-utakmica__rez--sat"}`}>
          {igrano ? (
            <>
              {home.current}
              <i>:</i>
              {away.current}
              {dodatak && <small className="kdr-utakmica__dodatak"><Dodatak tekst={dodatak} /></small>}
            </>
          ) : (
            (otkazano ?? (ms != null && imaSatnicu(ms) ? formatKickoff(ms) : "–:–"))
          )}
        </span>
        {tim(m.awayTeam)}
      </span>
      <span className="kdr-utakmica__dno">
        <span className="kdr-utakmica__dan">{ms != null ? formatDanKratko(ms) : "Termin nije objavljen"}</span>
        {ishod && <Pilula ishod={ishod} />}
      </span>
    </Link>
  );
}

/** Zadnja i sljedeća utakmica kategorije s vezama na raspored i tablicu. */
export function RasporedKadra({ podaci }: { podaci: PodaciKadra }) {
  const { kategorija, zadnja, sljedeca, ourTeamId } = podaci;
  const liga = kategorija.natjecanja.find((n) => !jeKup(n)) ?? null;

  if (kategorija.natjecanja.length === 0) return null;

  return (
    <section className="kdr-raspored" aria-labelledby="raspored-naslov">
      <div className="omot">
        <div className="kdr-raspored__glava">
          <h2 id="raspored-naslov" className="natj-h2">
            Utakmice
          </h2>
          <p className="kdr-raspored__veze">
            <Link href={putanjaRasporeda(kategorija)} className="kdr-raspored__veza" prefetch={false}>
              Raspored i rezultati <span aria-hidden>→</span>
            </Link>
            {liga && (
              <Link href={putanjaNatjecanja(liga)} className="kdr-raspored__veza" prefetch={false}>
                Tablica <span aria-hidden>→</span>
              </Link>
            )}
          </p>
        </div>
        {zadnja || sljedeca ? (
          <>
            <div className="kdr-raspored__par">
              {zadnja && <Utakmica m={zadnja} oznaka="Zadnja odigrana" ourTeamId={ourTeamId} />}
              {sljedeca && <Utakmica m={sljedeca} oznaka="Sljedeća" ourTeamId={ourTeamId} />}
            </div>
            {zadnja && <LegendaForme className="kdr-raspored__legenda" />}
          </>
        ) : (
          <Prazno znak="–">
            <p>HNS nije objavio raspored ove kategorije.</p>
          </Prazno>
        )}
      </div>
    </section>
  );
}

/** Noćnoplavi heroj kadra kao na natjecanju: mrvice, sezona, naziv kategorije i broj igrača. */
export function HerojKadra({ podaci }: { podaci: PodaciKadra }) {
  const { kategorija, grupe, sezona } = podaci;
  const broj = grupe.reduce((s, g) => s + g.clanovi.length, 0);
  const oznakaS = sezona != null ? oznakaSezone(sezona) : null;

  return (
    <header className="natj-heroj kdr-heroj">
      <div className="omot natj-heroj__omot">
        <div className="natj-heroj__glavno">
          <Mrvice
            stavke={[
              { naziv: "Početna", href: "/" },
              ...(kategorija.slug === "seniori"
                ? [{ naziv: "Momčad" }]
                : [{ naziv: "Momčad", href: "/momcad" }, { naziv: kategorija.naziv }]),
            ]}
          />
          {oznakaS && <p className="natj-heroj__sezona mono">{oznakaS}</p>}
          <h1 className="natj-heroj__naslov kdr-heroj__naslov">
            <span className="sr">Momčad, </span>
            {kategorija.naziv}
          </h1>
        </div>
        {broj > 0 && (
          <p className="kdr-heroj__broj">
            <b>{broj}</b>
            <span>{pluralForm(broj, IGRAC)}</span>
          </p>
        )}
      </div>
    </header>
  );
}

export default function Kadar({ podaci, kategorije }: { podaci: PodaciKadra; kategorije: KategorijaKadra[] }) {
  const { kategorija, grupe, odigrano, sezona } = podaci;
  const broj = grupe.reduce((s, g) => s + g.clanovi.length, 0);
  const oznakaS = sezona != null ? oznakaSezone(sezona) : null;
  const ligaKadra = najcescaLiga(grupe.flatMap((g) => g.clanovi));

  return (
    <article className="kdr">
      <HerojKadra podaci={podaci} />

      <Kategorije kategorije={kategorije} aktivna={kategorija.slug} />

      <section className="kdr-kadar" aria-label={`Kadar, ${kategorija.naziv}`}>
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
            {ligaKadra && (
              <p className="kdr-kadar__liga">
                Nastupi, golovi i minute: <b>{ligaKadra}</b>
                {oznakaS && <span>{oznakaS}</span>}
              </p>
            )}
            {grupe.map((g) => (
              <section key={g.naziv} className="kdr-grupa" aria-labelledby={`grupa-${g.naziv}`}>
                <h2 id={`grupa-${g.naziv}`} className="kdr-grupa__naslov">
                  {g.naziv}
                </h2>
                <ol className="kdr-mreza">
                  {g.clanovi.map((c) => (
                    <Kartica key={c.kljuc} c={c} liga={ligaKadra} />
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
