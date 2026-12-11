import Link from "next/link";
import Crest from "@/components/home/Crest";
import Meta from "@/components/home/Meta";
import { Forma, LegendaForme } from "@/components/zajednicko/Forma";
import Mrvice from "@/components/zajednicko/Mrvice";
import TaboviKategorija from "@/components/zajednicko/TaboviKategorija";
import { isFinished, liveMinute } from "@/lib/hns/matchStatus";
import {
  competitionLabel,
  dodatakRezultata,
  formatKickoff,
  formatMatchDay,
  formatRound,
  imaSatnicu,
  ISHOD,
} from "@/lib/format";
import { pretplataNaKalendar } from "@/lib/kalendar";
import { nasIshod, nazivNatjecanja, putanjaNatjecanja, type NasPolozaj } from "@/lib/natjecanje";
import { putanjaRasporeda, type Kategorija, type Mjesec, type RasporedStranice } from "@/lib/raspored";
import { BASE_URL } from "@/lib/siteUrl";
import { putanjaUtakmice, stanjeUtakmice } from "@/lib/utakmica";
import type { Competition, Match } from "@/types/hns";
import Pretplata from "./Pretplata";
import Red, { bezSatnice, ime, KLASA_KATEGORIJE } from "./Red";
import RedUzivo from "./RedUzivo";
import { TvojaKategorija, ZapamtiKategoriju } from "./Zapamti";
import Dodatak from "@/components/zajednicko/Dodatak";

export interface NaTablici {
  natjecanje: Competition;
  polozaj: NasPolozaj;
}

/** Veličina grba iz CSS-a (`.kar__tim img`), da srcset ne bira 256 px za grb od 52 px. */
const GRB_VELIKI = "(max-width: 639px) 52px, (max-width: 800px) 64px, (max-width: 1300px) 8vw, 104px";

const GRB_MALI = "(max-width: 639px) 34px, 48px";

/**
 * Raspored i rezultati: noćnoplavi vrh sa sljedećom utakmicom (na `/utakmice`
 * sljedeća svake kategorije), sticky chipovi kategorija i popis po mjesecima.
 * Buduće su prve; odigrane su u istom HTML-u, sklopljene u `<details>` dok
 * postoje buduće.
 */
export default function Raspored({
  model,
  kategorija,
  ourTeamId,
  naTablici = [],
}: {
  model: RasporedStranice;
  kategorija: Kategorija | null;
  ourTeamId: number;
  naTablici?: NaTablici[];
}) {
  const { kategorije, sljedece, nadolazece, odigrane, brojOdigranih, skraceneOdigrane, skraceneNadolazece, sezona, uzivo } = model;
  const redovi = { svi: !kategorija, ourTeamId, uzivo: new Set(uzivo) };
  const prazno = nadolazece.length === 0 && odigrane.length === 0;
  const zadnja = odigrane.flatMap((g) => g.utakmice).find(isFinished) ?? null;
  // Kategorija bez budućih utakmica drži zadnji rezultat na vrhu; popis ga ne ponavlja.
  const naVrhu = kategorija && nadolazece.length === 0 ? zadnja : null;
  const popisOdigranih = naVrhu
    ? odigrane
        .map((g) => ({ ...g, utakmice: g.utakmice.filter((m) => m !== naVrhu) }))
        .filter((g) => g.utakmice.length > 0)
    : odigrane;

  return (
    <div className="raspored">
      <section className="rvrh" aria-labelledby="raspored-naslov">
        <div className="omot rvrh__omot">
          <Mrvice
            className="rvrh__mrvice"
            stavke={[
              { naziv: "Početna", href: "/" },
              kategorija ? { naziv: "Utakmice", href: "/utakmice" } : { naziv: "Utakmice" },
              ...(kategorija ? [{ naziv: kategorija.naziv }] : []),
            ]}
          />
          <div className="rvrh__glava">
            <h1 className="rvrh__naslov" id="raspored-naslov">
              {kategorija ? (
                <em>{kategorija.naziv}</em>
              ) : (
                <>
                  Sve <em>utakmice</em>
                </>
              )}
              <span className="sr">: raspored i rezultati</span>
            </h1>
            <Meta className="rvrh__pod mono" stavke={["Raspored i rezultati", sezona]} />
            <div className="rvrh__akcije">
              {kategorija ? (
                <ZapamtiKategoriju slug={kategorija.slug} />
              ) : (
                <TvojaKategorija kategorije={kategorije} />
              )}
              {!prazno && (
                <Pretplata
                  naziv={kategorija ? `Utakmice: ${kategorija.naziv}` : "Utakmice svih kategorija"}
                  poveznice={pretplataNaKalendar(kategorija, BASE_URL)}
                />
              )}
            </div>
          </div>

          <Sljedece
            utakmice={sljedece}
            zadnja={zadnja}
            svi={!kategorija}
            seniori={kategorije.find((k) => k.slug === "seniori") ?? null}
            ourTeamId={ourTeamId}
            prazno={prazno}
            naTablici={naTablici}
          />
        </div>
      </section>

      {kategorije.length > 0 && (
        <TaboviKategorija
          aktivna={kategorija?.slug ?? "sve"}
          stavke={[null, ...kategorije].map((k) => ({
            kljuc: k?.slug ?? "sve",
            naziv: k ? k.naziv : "Sve",
            href: putanjaRasporeda(k),
          }))}
        />
      )}

      <div className="omot rtijelo">
        {prazno ? (
          <div className="prazno rprazno">
            <span className="prazno__znak" aria-hidden>
              0
            </span>
            <p className="rprazno__naslov">Utakmice nisu objavljene</p>
            <p>Raspored i rezultati pojavljuju se ovdje čim ih HNS objavi.</p>
          </div>
        ) : (
          <>
            {/* bez zakazanih utakmica to već kaže blok na vrhu */}
            {nadolazece.length > 0 && (
              <section aria-labelledby="nadolazece-naslov">
                <h2 className="sr" id="nadolazece-naslov">
                  Raspored
                </h2>
                <Mjeseci mjeseci={nadolazece} {...redovi} />
              </section>
            )}

            {odigrane.length > 0 && (
              <details className="odigrane" open={nadolazece.length === 0}>
                <summary className="odigrane__gumb">
                  <span>
                    Odigrane utakmice <span className="odigrane__broj mono">{brojOdigranih}</span>
                  </span>
                  <span className="odigrane__znak" aria-hidden />
                </summary>
                <section aria-labelledby="odigrane-naslov">
                  <h2 className="sr" id="odigrane-naslov">
                    Rezultati
                  </h2>
                  {/* legenda je već uz tablicu na vrhu kategorije */}
                  {naTablici.length === 0 && <LegendaForme className="odigrane__legenda" />}
                  <Mjeseci mjeseci={popisOdigranih} {...redovi} />
                </section>
              </details>
            )}

            {(skraceneOdigrane || skraceneNadolazece) && (
              <nav className="svi-rez" aria-labelledby="svi-rez-naslov">
                <h2 className="svi-rez__naslov" id="svi-rez-naslov">
                  Cijela sezona po kategorijama
                </h2>
                <ul className="svi-rez__niz">
                  {kategorije.map((k) => (
                    <li key={k.slug}>
                      <a href={putanjaRasporeda(k)} className="svi-rez__veza">
                        {k.naziv} <span aria-hidden>→</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Sljedece({
  utakmice,
  zadnja,
  svi,
  seniori,
  ourTeamId,
  prazno,
  naTablici,
}: {
  utakmice: Match[];
  zadnja: Match | null;
  svi: boolean;
  seniori: Kategorija | null;
  ourTeamId: number;
  prazno: boolean;
  naTablici: NaTablici[];
}) {
  if (svi) {
    if (utakmice.length === 0) return <SljedecaPrazna prazno={prazno} />;

    // Seniori su prva kartica i kad nemaju termin: navijač ih traži prve.
    const bezSeniora = seniori != null && !utakmice.some((m) => competitionLabel(m.competition?.name ?? "").isSenior);

    return (
      <div className="slj">
        <p className="slj__lbl">Sljedeća po kategoriji</p>
        <ul className="slj__niz">
          {bezSeniora && (
            <li style={{ "--i": 0 } as React.CSSProperties}>
              <BezTermina kategorija={seniori} />
            </li>
          )}
          {utakmice.map((m, i) => (
            <li key={m.id} style={{ "--i": i + (bezSeniora ? 1 : 0) } as React.CSSProperties}>
              <Kartica m={m} ourTeamId={ourTeamId} />
            </li>
          ))}
        </ul>
        {utakmice.some(bezSatnice) && <NapomenaSatnice className="slj__napomena" />}
      </div>
    );
  }

  // Kategorija bez zakazane utakmice na vrhu drži zadnji rezultat, ne prazninu.
  const m = utakmice[0] ?? zadnja;

  if (!m) return <SljedecaPrazna prazno={prazno} />;

  return (
    <div className="slj">
      <p className="slj__lbl">{utakmice[0] ? "Sljedeća" : "Zadnja utakmica"}</p>
      <div
        className={`slj__mreza${naTablici.length === 1 ? " slj__mreza--tablica" : ""}${naTablici.length > 1 ? " slj__mreza--lige" : ""}`}
      >
        <Kartica m={m} ourTeamId={ourTeamId} velika />
        {naTablici.length > 0 && (
          <div className="ntab-niz" style={{ "--lige": naTablici.length } as React.CSSProperties}>
            {naTablici.map((t) => (
              <Tablica key={t.natjecanje.id} {...t} />
            ))}
            <LegendaForme className="ntab-niz__legenda" />
          </div>
        )}
      </div>
      {!utakmice[0] ? (
        <p className="slj__napomena mono">Sljedeći termin nije objavljen</p>
      ) : (
        bezSatnice(m) && <NapomenaSatnice className="slj__napomena" />
      )}
    </div>
  );
}

/** Jedna napomena za skupinu utakmica bez satnice; u kartici i retku stoji "–:–". */
function NapomenaSatnice({ className }: { className: string }) {
  return (
    <p className={`${className} mono`}>
      <span aria-hidden>–:– </span>Satnica nije objavljena
    </p>
  );
}

/** Kartica kategorije bez zakazane utakmice, na mjestu njene sljedeće. */
function BezTermina({ kategorija }: { kategorija: Kategorija }) {
  return (
    <Link className="kar kar--bez-termina" href={putanjaRasporeda(kategorija)} prefetch={false}>
      <span className="kar__vrh">
        <span className={KLASA_KATEGORIJE}>{kategorija.naziv}</span>
      </span>
      <span className="kar__pauza">
        <span className="kar__kutija kar__kutija--bez" aria-hidden>
          –:–
        </span>
        <span className="kar__pauza-tekst">Sljedeći termin nije objavljen</span>
      </span>
      <span className="kar__mjesto mono">
        Raspored i rezultati <span aria-hidden>→</span>
      </span>
    </Link>
  );
}

function SljedecaPrazna({ prazno }: { prazno: boolean }) {
  return (
    <div className="slj slj--prazno">
      <p className="slj__lbl">Sljedeća</p>
      <div className="slj__pauza">
        <span className="slj__crtice mono" aria-hidden>
          –
        </span>
        <p>
          <b>{prazno ? "Raspored nije objavljen" : "Nema zakazane utakmice"}</b>
          <span>Termin stiže s HNS-a čim bude objavljen.</span>
        </p>
      </div>
    </div>
  );
}

/** Blok uz semafor kategorije: naše mjesto i bodovi, poveznica na ligu. */
function Tablica({ natjecanje, polozaj }: NaTablici) {
  const { naziv } = nazivNatjecanja(natjecanje);

  return (
    <Link className="ntab" href={putanjaNatjecanja(natjecanje)} prefetch={false}>
      <span className="ntab__lbl">{naziv}</span>
      <span className="ntab__brojke">
        <span className="ntab__mjesto">{polozaj.mjesto}.</span>
        <span className="ntab__bod">
          {polozaj.bodovi} <small>bod.</small>
        </span>
      </span>
      {polozaj.forma.length > 0 && <Forma forma={polozaj.forma} className="ntab__forma" />}
      <span className="ntab__liga">
        Tablica <span aria-hidden>→</span>
      </span>
    </Link>
  );
}

/** Semafor utakmice: grb · satnica u zlatnoj kutiji (ili rezultat) · grb, ispod dan, igralište i kategorija. */
function Kartica({ m, ourTeamId, velika = false }: { m: Match; ourTeamId: number; velika?: boolean }) {
  const label = competitionLabel(m.competition?.name ?? "");
  const ms = m.kickoffAtUtcMs;
  const stanje = stanjeUtakmice(m);
  const uzivo = stanje === "uzivo";
  const ishod = nasIshod(m, ourTeamId);
  const dodatak = dodatakRezultata(m.score);
  const satnica = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;
  const igraliste = m.facility ? [m.facility.name, velika ? m.facility.place : null].filter(Boolean).join(", ") : null;
  const sadrzaj = (
    <>
      <span className="kar__vrh">
        {/* na stranici kategorije oznaka nosi samo godište, kategoriju već kaže naslov */}
        {(!velika || label.godiste) && <span className={KLASA_KATEGORIJE}>{label.category}</span>}
        <Meta className="kar__liga" stavke={[m.competition ? nazivNatjecanja(m.competition).naziv : label.competition, velika && formatRound(m.round)]} />
      </span>
      <span className="kar__par">
        <span className="kar__tim kar__tim--d">
          <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={velika ? 96 : 56} priority={velika} sizes={velika ? GRB_VELIKI : GRB_MALI} />
          <span className={`kar__ime${m.homeTeam?.id === ourTeamId ? " mi" : ""}`}>{ime(m.homeTeam)}</span>
        </span>
        <span className="kar__sredina">
          {ms != null && <span className="kar__dan">{formatMatchDay(ms)}</span>}
          {ishod ? (
            <span className="kar__kutija kar__kutija--rez">
              {m.score.home.current}:{m.score.away.current}
            </span>
          ) : uzivo ? (
            <span className="kar__kutija kar__kutija--uzivo">
              {m.score.home.current ?? 0}:{m.score.away.current ?? 0}
            </span>
          ) : satnica ? (
            <span className="kar__kutija">{satnica}</span>
          ) : (
            <span className="kar__kutija kar__kutija--bez">
              <span aria-hidden>–:–</span>
              <span className="sr">Satnica nije objavljena</span>
            </span>
          )}
          {ishod && dodatak && <span className="kar__dodatak mono"><Dodatak tekst={dodatak} /></span>}
          {ishod && (
            <span className={`kar__ishod forma__k--${ISHOD[ishod].slovo}`}>
              <span aria-hidden>{ISHOD[ishod].slovo}</span>
              <span className="sr">{ISHOD[ishod].rijec}</span>
            </span>
          )}
          {uzivo && (
            <span className="kar__uzivo">
              <i aria-hidden /> Uživo {liveMinute(m)}
            </span>
          )}
        </span>
        <span className="kar__tim kar__tim--g">
          <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={velika ? 96 : 56} priority={velika} sizes={velika ? GRB_VELIKI : GRB_MALI} />
          <span className={`kar__ime${m.awayTeam?.id === ourTeamId ? " mi" : ""}`}>{ime(m.awayTeam)}</span>
        </span>
      </span>
      {!velika && (
        <span className="kar__imena">
          <span className={m.homeTeam?.id === ourTeamId ? "mi" : undefined}>{ime(m.homeTeam)}</span>
          <span aria-hidden> - </span>
          <span className="sr"> - </span>
          <span className={m.awayTeam?.id === ourTeamId ? "mi" : undefined}>{ime(m.awayTeam)}</span>
        </span>
      )}
      {igraliste && <span className="kar__mjesto mono">{igraliste}</span>}
      {velika && m.allowDetail !== false && (
        <span className="kar__akcija" aria-hidden>
          {ishod ? "Detalji utakmice" : "Najava utakmice"} <span>→</span>
        </span>
      )}
    </>
  );
  const klasa = `kar${velika ? " kar--velika" : ""}`;
  const opis = `${ime(m.homeTeam)} - ${ime(m.awayTeam)}, ${label.category}`;

  return m.allowDetail !== false && m.id != null ? (
    <Link className={klasa} href={putanjaUtakmice(m)} aria-label={opis} prefetch={false}>
      {sadrzaj}
    </Link>
  ) : (
    <div className={klasa}>{sadrzaj}</div>
  );
}

function Mjeseci({
  mjeseci,
  svi,
  ourTeamId,
  uzivo,
}: {
  mjeseci: Mjesec[];
  svi: boolean;
  ourTeamId: number;
  uzivo: Set<number>;
}) {
  // Prvi mjesec otvoren; ostali sklopljeni da popis na mobitelu ne bude beskrajan.
  return mjeseci.map((g, i) => {
    const glava = (
      <>
        <h3 className="mjesec__naslov" id={`mj-${g.kljuc}`}>
          {g.naslov}
          {i > 0 && <span className="mjesec__broj mono">{g.utakmice.length}</span>}
        </h3>
        {g.utakmice.some(bezSatnice) && <NapomenaSatnice className="mjesec__napomena" />}
        {i > 0 && <span className="mjesec__znak" aria-hidden />}
      </>
    );
    const redovi = (
      <ol className="redovi">
        {g.utakmice.map((m) => (
          <li key={m.id}>
            {m.id != null && uzivo.has(m.id) ? (
              <RedUzivo m={{ ...m, id: m.id }} svi={svi} ourTeamId={ourTeamId} />
            ) : (
              <Red m={m} svi={svi} ourTeamId={ourTeamId} />
            )}
          </li>
        ))}
      </ol>
    );

    return i === 0 ? (
      <section key={g.kljuc} className="mjesec" aria-labelledby={`mj-${g.kljuc}`}>
        <div className="mjesec__glava">{glava}</div>
        {redovi}
      </section>
    ) : (
      <details key={g.kljuc} className="mjesec mjesec--sklop">
        <summary className="mjesec__glava">{glava}</summary>
        {redovi}
      </details>
    );
  });
}
