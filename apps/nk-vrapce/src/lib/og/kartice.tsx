import "server-only";
import type { NasPolozaj } from "@/lib/natjecanje";
import type { Match } from "@/types/hns";
import { imeTima, naslovKartice, naslovNatjecanja, sredinaUtakmice, vrhUtakmice } from "./kartica";
import { BOJE, Dvotocka, Grb, kartica, Labela, Meta, MONO, Natpis, nasGrb, naslovnaSlika, Oznaka, Okvir, Plocica, grbTima } from "./okvir";

/**
 * OG kartice NK Vrapče, svaka u istom `Okvir`u. Primaju gotove podatke;
 * dohvat i pričuva (slika sajta) su u `opengraph-image` rutama.
 */

function Tim({ ime, grb, mi }: { ime: string; grb: string | null; mi: boolean }) {
  const { tekst, velicina } = imeTima(ime);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 330 }}>
      <Grb src={grb} velicina={150} />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginTop: 22,
          fontSize: velicina,
          lineHeight: 0.95,
          textAlign: "center",
          textTransform: "uppercase",
          color: mi ? BOJE.zlato : BOJE.papir,
        }}
      >
        {tekst}
      </div>
    </div>
  );
}

/** Sat na dvije pločice kao na početnoj ("9" i "45"), ili datum kad satnice nema. */
function Termin({ dan, sat }: { dan: string | null; sat: string | null }) {
  if (!sat) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Labela boja={BOJE.zlato}>{dan ? "Satnica nije objavljena" : "Termin nije objavljen"}</Labela>
        {dan && <div style={{ display: "flex", fontSize: 72, textTransform: "uppercase" }}>{dan}</div>}
      </div>
    );
  }

  const [sati, minute] = sat.split(":");

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
      <div style={{ display: "flex", fontFamily: MONO, fontSize: 30, letterSpacing: "0.12em", textTransform: "uppercase", color: BOJE.zlato }}>
        {dan}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Plocica znak={sati} visina={170} mi sat />
        <Dvotocka velicina={12} />
        <Plocica znak={minute} visina={170} sat />
      </div>
    </div>
  );
}

/**
 * Utakmica: grbovi i rezultat na pločicama (odigrana i uživo) ili dan i
 * satnica (najava). Ispod kategorija, natjecanje i kolo, a uz članak o
 * utakmici naslov članka.
 */
export async function karticaUtakmice(m: Match, ourTeamId: number, naslovClanka?: string) {
  const [grb, doma, gost] = await Promise.all([nasGrb(), grbTima(m.homeTeam, ourTeamId), grbTima(m.awayTeam, ourTeamId)]);
  const sredina = sredinaUtakmice(m);
  const vrh = vrhUtakmice(m);
  const miDoma = m.homeTeam?.id === ourTeamId;
  const clanak = naslovClanka ? naslovKartice(naslovClanka) : null;

  return kartica(
    <Okvir grb={grb} desno={<Natpis>{sredina.natpis}</Natpis>}>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
        <Tim ime={m.homeTeam?.name ?? "Domaćin"} grb={doma} mi={miDoma} />
        {sredina.vrsta === "rezultat" ? (
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Plocica znak={String(sredina.doma)} visina={clanak ? 170 : 200} mi={miDoma} />
            <Dvotocka velicina={14} />
            <Plocica znak={String(sredina.gost)} visina={clanak ? 170 : 200} mi={!miDoma && m.awayTeam?.id === ourTeamId} />
          </div>
        ) : (
          <Termin dan={sredina.dan} sat={sredina.sat} />
        )}
        <Tim ime={m.awayTeam?.name ?? "Gost"} grb={gost} mi={m.awayTeam?.id === ourTeamId} />
      </div>
      {clanak ? (
        <div style={{ display: "flex", paddingTop: 20, borderTop: `3px solid ${BOJE.zlato}`, fontSize: Math.min(clanak.velicina, 44), lineHeight: 1.05 }}>
          {clanak.tekst.toLocaleUpperCase("hr")}
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 18, paddingTop: 22, borderTop: `1px solid ${BOJE.crta}` }}>
          {vrh.kategorija && <Oznaka>{vrh.kategorija}</Oznaka>}
          <Meta stavke={vrh.stavke} />
        </div>
      )}
    </Okvir>,
  );
}

/** Golemi naziv lijevo, kao naslov heroja natjecanja i kategorije. */
function Naslov({ naziv, oznaka, stavke }: { naziv: string; oznaka?: string; stavke: string[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, gap: 26, paddingRight: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        {oznaka && <Oznaka>{oznaka}</Oznaka>}
        <Meta stavke={stavke} />
      </div>
      <div
        style={{
          display: "flex",
          fontSize: naslovNatjecanja(naziv),
          lineHeight: 0.92,
          letterSpacing: "-0.01em",
          textTransform: "uppercase",
        }}
      >
        {naziv}
      </div>
    </div>
  );
}

/** Broj na pločicama, znamenka po pločici, s oznakom ispod (`MJESTO`, `BODOVA`). */
function Broj({ broj, labela, mi = false }: { broj: number; labela: string; mi?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 8 }}>
        {String(broj)
          .split("")
          .map((z, i) => (
            <Plocica key={i} znak={z} visina={150} mi={mi} />
          ))}
      </div>
      <Labela>{labela}</Labela>
    </div>
  );
}

/** Naše mjesto i bodovi na pločicama, kao semafor heroja natjecanja. */
function Polozaj({ polozaj, liga }: { polozaj: NasPolozaj; liga?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {liga && <Labela boja={BOJE.zlato}>{liga}</Labela>}
      <div style={{ display: "flex", gap: 36 }}>
        <Broj broj={polozaj.mjesto} labela="Mjesto" mi />
        <Broj broj={polozaj.bodovi} labela={polozaj.bodovi === 1 ? "Bod" : "Bodova"} />
      </div>
    </div>
  );
}

/** Natjecanje: naziv, a uz ligu s tablicom naše mjesto i bodovi na pločicama. */
export async function karticaNatjecanja({
  naziv,
  kategorija,
  sezona,
  polozaj,
}: {
  naziv: string;
  kategorija: string;
  sezona: string | null;
  polozaj: NasPolozaj | null;
}) {
  const grb = await nasGrb();

  return kartica(
    <Okvir grb={grb}>
      <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
        <Naslov naziv={naziv} oznaka={kategorija} stavke={sezona ? [sezona] : []} />
        {polozaj && <Polozaj polozaj={polozaj} />}
      </div>
    </Okvir>,
  );
}

/** Kategorija: naziv uzrasta i sljedeća utakmica (grbovi, dan i satnica), bez nje mjesto u ligi. */
export async function karticaKategorije({
  naziv,
  sezona,
  sljedeca,
  naTablici,
  ourTeamId,
}: {
  naziv: string;
  sezona: string | null;
  sljedeca: Match | null;
  /** Mjesto u ligi kategorije: stoji umjesto sljedeće utakmice kad je nema (zimska stanka). */
  naTablici: { liga: string; polozaj: NasPolozaj } | null;
  ourTeamId: number;
}) {
  const [grb, doma, gost] = await Promise.all([
    nasGrb(),
    sljedeca ? grbTima(sljedeca.homeTeam, ourTeamId) : null,
    sljedeca ? grbTima(sljedeca.awayTeam, ourTeamId) : null,
  ]);

  const sredina = sljedeca ? sredinaUtakmice(sljedeca) : null;
  const vrh = sljedeca ? vrhUtakmice(sljedeca) : null;

  return kartica(
    <Okvir grb={grb}>
      <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
        <Naslov naziv={naziv} stavke={["Raspored i rezultati", ...(sezona ? [sezona] : [])]} />
        {sljedeca && sredina ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 22,
              width: 440,
              padding: "30px 28px",
              background: "rgba(11, 24, 70, .55)",
              border: `1px solid ${BOJE.crta}`,
            }}
          >
            <Labela boja={BOJE.zlato}>Sljedeća utakmica</Labela>
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <Grb src={doma} velicina={96} />
              <div style={{ display: "flex", fontSize: 30, color: BOJE.naPlavoj }}>-</div>
              <Grb src={gost} velicina={96} />
            </div>
            <div style={{ display: "flex", fontSize: 30, textTransform: "uppercase", textAlign: "center" }}>
              {`${imeTima(sljedeca.homeTeam?.name ?? "Domaćin").tekst} - ${imeTima(sljedeca.awayTeam?.name ?? "Gost").tekst}`}
            </div>
            <div style={{ display: "flex", fontFamily: MONO, fontSize: 28, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              {sredina.vrsta === "rezultat"
                ? `${sredina.doma}:${sredina.gost} · ${sredina.natpis}`
                : [sredina.dan, sredina.sat].filter(Boolean).join(" · ")}
            </div>
            {vrh && <Meta stavke={vrh.stavke} velicina={20} />}
          </div>
        ) : (
          naTablici && <Polozaj polozaj={naTablici.polozaj} liga={naTablici.liga} />
        )}
      </div>
    </Okvir>,
  );
}

/**
 * Novost: naslovna slika preko cijele kartice i naslov na noćnoplavoj traci
 * pri dnu. Bez slike traka stoji na dubini.
 */
export async function karticaNovosti({ naslov, datum, slika }: { naslov: string; datum: string | null; slika: string | null }) {
  const [grb, pozadina] = await Promise.all([nasGrb(), naslovnaSlika(slika)]);
  const { tekst, velicina } = naslovKartice(naslov);

  return kartica(
    <Okvir
      grb={grb}
      pozadina={
        pozadina ? (
          <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, display: "flex" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- satori crta samo <img> */}
            <img src={pozadina} width={1200} height={630} alt="" style={{ objectFit: "cover" }} />
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: 1200,
                height: 630,
                display: "flex",
                backgroundImage: "linear-gradient(to bottom, rgba(11,24,70,.9) 0%, rgba(11,24,70,.55) 16%, rgba(11,24,70,0) 32%, rgba(11,24,70,0) 45%, rgba(11,24,70,.6) 100%)",
              }}
            />
          </div>
        ) : undefined
      }
    >
      <div style={{ display: "flex", flex: 1 }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          margin: "0 -56px -44px",
          padding: "28px 56px 40px",
          background: pozadina ? "rgba(11, 24, 70, .92)" : "transparent",
          borderTop: `4px solid ${BOJE.zlato}`,
        }}
      >
        <Labela boja={BOJE.zlato}>{["Novosti", datum].filter(Boolean).join(" · ")}</Labela>
        {/* Verzal u kodu: satori uz `textTransform` mjeri razmake prema malim slovima. */}
        <div style={{ display: "flex", fontSize: velicina, lineHeight: 1.02 }}>{tekst.toLocaleUpperCase("hr")}</div>
      </div>
    </Okvir>,
  );
}

/** Igrač: ime i kategorija, a nastupi i golovi prvog natjecanja na pločicama. */
export async function karticaIgraca({
  ime,
  kategorija,
  natjecanje,
}: {
  ime: string;
  kategorija: string;
  natjecanje: { naziv: string; sezona: string | null; nastupi: number; golovi: number } | null;
}) {
  const grb = await nasGrb();

  return kartica(
    <Okvir grb={grb}>
      <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
        <Naslov naziv={ime} oznaka={kategorija} stavke={natjecanje?.sezona ? [natjecanje.sezona] : []} />
        {natjecanje && (
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <Labela boja={BOJE.zlato}>{natjecanje.naziv}</Labela>
            <div style={{ display: "flex", gap: 36 }}>
              <Broj broj={natjecanje.nastupi} labela="Nastupi" mi />
              <Broj broj={natjecanje.golovi} labela="Golovi" />
            </div>
          </div>
        )}
      </div>
    </Okvir>,
  );
}
