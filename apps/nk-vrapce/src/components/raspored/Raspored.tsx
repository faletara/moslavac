import Link from "next/link";
import Crest from "@/components/home/Crest";
import Meta from "@/components/home/Meta";
import { calledOffLabel, isFinished, liveMinute } from "@/lib/hns/matchStatus";
import {
  competitionLabel,
  formatKickoff,
  formatMatchDay,
  formatRound,
  imaSatnicu,
  ISHOD,
  shortTeamName,
  zagrebDate,
} from "@/lib/format";
import { pretplataNaKalendar } from "@/lib/kalendar";
import { nasIshod, nazivNatjecanja, putanjaNatjecanja, type NasPolozaj } from "@/lib/natjecanje";
import { putanjaRasporeda, type Kategorija, type Mjesec, type RasporedStranice } from "@/lib/raspored";
import { BASE_URL } from "@/lib/siteUrl";
import { putanjaUtakmice, stanjeUtakmice } from "@/lib/utakmica";
import type { Competition, Match, Team } from "@/types/hns";
import Chipovi from "./Chipovi";
import Pretplata from "./Pretplata";
import { TvojaKategorija, ZapamtiKategoriju } from "./Zapamti";

export interface NaTablici {
  natjecanje: Competition;
  polozaj: NasPolozaj;
}

/** Veličina grba iz CSS-a (`.kar__tim img`), da srcset ne bira 256 px za grb od 52 px. */
const GRB_VELIKI = "(max-width: 639px) 52px, (max-width: 800px) 64px, (max-width: 1300px) 8vw, 104px";

const GRB_MALI = "(max-width: 639px) 34px, 48px";

function ime(team: Team | null): string {
  return team ? shortTeamName(team.name) : "?";
}

function klasaUzrasta(m: Match): string {
  const { uzrast } = competitionLabel(m.competition?.name ?? "");

  return `oznaka oznaka--uzrast oznaka--${uzrast.toLocaleLowerCase("hr").replace(/\s+/g, "-")}`;
}

/** "13/12" */
function datumBroj(ms: number): string {
  const d = zagrebDate(ms);

  return `${d.day}/${d.month}`;
}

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
  naTablici = null,
}: {
  model: RasporedStranice;
  kategorija: Kategorija | null;
  ourTeamId: number;
  naTablici?: NaTablici | null;
}) {
  const { kategorije, sljedece, nadolazece, odigrane, brojOdigranih, skraceneOdigrane, sezona } = model;
  const prazno = nadolazece.length === 0 && odigrane.length === 0;

  return (
    <div className="raspored">
      <section className="rvrh" aria-labelledby="raspored-naslov">
        <div className="omot rvrh__omot">
          <nav aria-label="Mrvice" className="rvrh__mrvice mono">
            <ol>
              <li>
                <Link href="/">Početna</Link>
              </li>
              <li>
                {kategorija ? <Link href="/utakmice">Utakmice</Link> : <span aria-current="page">Utakmice</span>}
              </li>
              {kategorija && (
                <li>
                  <span aria-current="page">{kategorija.naziv}</span>
                </li>
              )}
            </ol>
          </nav>
          <div className="rvrh__glava">
            <h1 className="rvrh__naslov" id="raspored-naslov">
              {kategorija ? kategorija.naziv : "Utakmice"}
              <span className="sr"> — raspored i rezultati</span>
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
            zadnja={odigrane.flatMap((g) => g.utakmice).find(isFinished) ?? null}
            svi={!kategorija}
            ourTeamId={ourTeamId}
            prazno={prazno}
            naTablici={naTablici}
          />
        </div>
      </section>

      {kategorije.length > 0 && <Chipovi kategorije={kategorije} aktivna={kategorija?.slug ?? null} />}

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
            {nadolazece.length > 0 ? (
              <section aria-labelledby="nadolazece-naslov">
                <h2 className="sr" id="nadolazece-naslov">
                  Raspored
                </h2>
                <Mjeseci mjeseci={nadolazece} svi={!kategorija} ourTeamId={ourTeamId} />
              </section>
            ) : (
              <div className="rpauza">
                <p className="rpauza__lbl mono">Raspored</p>
                <p className="rpauza__naslov">Nema zakazanih utakmica</p>
                <p className="rpauza__tekst">Novi termini pojavljuju se ovdje čim ih HNS objavi.</p>
              </div>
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
                  <Mjeseci mjeseci={odigrane} svi={!kategorija} ourTeamId={ourTeamId} />
                </section>
              </details>
            )}

            {skraceneOdigrane && (
              <nav className="svi-rez" aria-labelledby="svi-rez-naslov">
                <h2 className="svi-rez__naslov" id="svi-rez-naslov">
                  Svi rezultati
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
  ourTeamId,
  prazno,
  naTablici,
}: {
  utakmice: Match[];
  zadnja: Match | null;
  svi: boolean;
  ourTeamId: number;
  prazno: boolean;
  naTablici: NaTablici | null;
}) {
  if (svi) {
    if (utakmice.length === 0) return <SljedecaPrazna prazno={prazno} />;

    return (
      <div className="slj">
        <p className="slj__lbl">Sljedeća po kategoriji</p>
        <ul className="slj__niz">
          {utakmice.map((m, i) => (
            <li key={m.id} style={{ "--i": i } as React.CSSProperties}>
              <Kartica m={m} ourTeamId={ourTeamId} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // Kategorija bez zakazane utakmice na vrhu drži zadnji rezultat, ne prazninu.
  const m = utakmice[0] ?? zadnja;

  if (!m) return <SljedecaPrazna prazno={prazno} />;

  return (
    <div className="slj">
      <p className="slj__lbl">{utakmice[0] ? "Sljedeća" : "Zadnja utakmica"}</p>
      <div className={`slj__mreza${naTablici ? " slj__mreza--tablica" : ""}`}>
        <Kartica m={m} ourTeamId={ourTeamId} velika />
        {naTablici && <Tablica {...naTablici} />}
      </div>
      {!utakmice[0] && <p className="slj__napomena mono">Sljedeći termin nije objavljen</p>}
    </div>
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
      <span className="ntab__lbl">Na tablici</span>
      <span className="ntab__brojke">
        <span className="ntab__mjesto">{polozaj.mjesto}.</span>
        <span className="ntab__bod">
          {polozaj.bodovi} <small>bod.</small>
        </span>
      </span>
      {polozaj.forma.length > 0 && (
        <span className="mforma ntab__forma">
          {polozaj.forma.map((f, i) => (
            <span key={i} className={`mforma__k forma__k--${ISHOD[f].slovo}`} title={ISHOD[f].rijec}>
              <span aria-hidden>{ISHOD[f].slovo}</span>
              <span className="sr">{ISHOD[f].rijec}</span>
            </span>
          ))}
        </span>
      )}
      <span className="ntab__liga">
        {naziv} <span aria-hidden>→</span>
        <span className="sr">, tablica</span>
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
  const satnica = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;
  const igraliste = m.facility ? [m.facility.name, velika ? m.facility.place : null].filter(Boolean).join(", ") : null;
  const sadrzaj = (
    <>
      <span className="kar__vrh">
        <span className={klasaUzrasta(m)}>{label.category}</span>
        <Meta className="kar__liga" stavke={[label.competition, velika && formatRound(m.round)]} />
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
            <span className="kar__bez mono">Satnica nije objavljena</span>
          )}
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
          <span aria-hidden> – </span>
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

function Mjeseci({ mjeseci, svi, ourTeamId }: { mjeseci: Mjesec[]; svi: boolean; ourTeamId: number }) {
  return mjeseci.map((g) => (
    <section key={g.kljuc} className="mjesec" aria-labelledby={`mj-${g.kljuc}`}>
      <h3 className="mjesec__naslov" id={`mj-${g.kljuc}`}>
        {g.naslov}
      </h3>
      <ol className="redovi">
        {g.utakmice.map((m) => (
          <li key={m.id}>
            <Red m={m} svi={svi} ourTeamId={ourTeamId} />
          </li>
        ))}
      </ol>
    </section>
  ));
}

/**
 * Red popisa. Na mobitelu jedan sitni red (datum, kategorija, liga, kolo,
 * doma/gosti) pa grb · rezultat ili satnica · grb; na desktopu datum je
 * veliki broj lijevo. Cijeli red je poveznica na utakmicu.
 */
function Red({ m, svi, ourTeamId }: { m: Match; svi: boolean; ourTeamId: number }) {
  const label = competitionLabel(m.competition?.name ?? "");
  const ms = m.kickoffAtUtcMs;
  const stanje = stanjeUtakmice(m);
  const otkazano = calledOffLabel(m);
  const ishod = nasIshod(m, ourTeamId);
  const { home, away } = m.score;
  const igrano = (stanje === "pregled" || stanje === "uzivo") && home.current != null && away.current != null;
  const satnica = ms != null && imaSatnicu(ms) ? formatKickoff(ms) : null;
  const doma = m.homeTeam?.id === ourTeamId;
  const dan = ms != null ? formatMatchDay(ms).split(",")[0] : null;
  const sadrzaj = (
    <>
      <span className="red__datum" aria-hidden>
        <span className={`red__broj${ms == null ? " red__broj--bez" : ""}`}>{ms != null ? datumBroj(ms) : "–"}</span>
        {dan && <span className="red__dan mono">{dan}</span>}
      </span>
      <span className="red__meta">
        <span className="red__mdatum">
          {ms != null ? `${dan} ${datumBroj(ms)}` : "Termin nije objavljen"}
        </span>
        {svi && <span className={klasaUzrasta(m)}>{label.category}</span>}
        <Meta
          className="red__liga"
          stavke={[doma ? "Doma" : "Gosti", label.competition, formatRound(m.round), m.facility?.name]}
        />
      </span>
      <span className="red__par">
        <span className={`red__tim red__tim--d${doma ? " mi" : ""}`}>
          <span className="red__ime">{ime(m.homeTeam)}</span>
          <Crest team={m.homeTeam} ourTeamId={ourTeamId} size={36} />
        </span>
        {otkazano ? (
          <span className="red__sred red__sred--otkazano">{otkazano}</span>
        ) : igrano ? (
          <span className={`red__sred red__sred--rez${stanje === "uzivo" ? " red__sred--uzivo" : ""}`}>
            {home.current}
            <i>:</i>
            {away.current}
          </span>
        ) : satnica ? (
          <span className="red__sred red__sred--sat">{satnica}</span>
        ) : (
          <span className="red__sred red__sred--bez">
            <span aria-hidden>–</span>
            <span className="sr">Satnica nije objavljena</span>
          </span>
        )}
        <span className={`red__tim red__tim--g${!doma && m.awayTeam?.id === ourTeamId ? " mi" : ""}`}>
          <Crest team={m.awayTeam} ourTeamId={ourTeamId} size={36} />
          <span className="red__ime">{ime(m.awayTeam)}</span>
        </span>
      </span>
      <span className="red__ishod">
        {ishod ? (
          <span className={`red__pil forma__k--${ISHOD[ishod].slovo}`} title={ISHOD[ishod].rijec}>
            <span aria-hidden>{ISHOD[ishod].slovo}</span>
            <span className="sr">{ISHOD[ishod].rijec}</span>
          </span>
        ) : stanje === "uzivo" ? (
          <span className="red__uzivo">
            <i aria-hidden />
            <span className="sr">Uživo </span>
            {liveMinute(m) ?? "Uživo"}
          </span>
        ) : null}
      </span>
    </>
  );
  const klasa = `red red--${stanje}`;

  // Običan <a>, ne <Link>: stotine redova kao klijentske komponente koče hidrataciju na mobitelu.
  return m.allowDetail !== false && m.id != null ? (
    <a className={klasa} href={putanjaUtakmice(m)}>
      {sadrzaj}
    </a>
  ) : (
    <div className={klasa}>{sadrzaj}</div>
  );
}
