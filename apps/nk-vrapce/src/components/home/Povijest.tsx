const PREKRETNICE = [
  { godina: 1938, naslov: "Osnutak", tekst: "Klub iz Vrapča osnovan je 1938. U ratu je gotovo cijela momčad otišla u partizane." },
  { godina: 1979, naslov: "Obnova", tekst: "Klub je obnovljen nakon godina pod imenima Vrapče-Mladost, Šparta-Vrapče i Šparta-Elektra." },
  { godina: 1990, naslov: "Kup ZNS-a", tekst: "Osvojen Kup ZNS-a, a u sezoni 1990./91. osmina finala Kupa protiv Hajduka." },
  { godina: 1992, naslov: "Druga HNL", tekst: "Od 1992. do 1997. pet sezona u 2. HNL." },
  { godina: 2018, naslov: "Opet Hajduk", tekst: "U sezoni 2018./19. drugi put osmina finala Kupa protiv Hajduka." },
];

/** Od 1938.: zalijepljen naslov lijevo, prekretnice čije se godine pune dok ulaze u ekran, Šitum i Graf na dnu. */
export default function Povijest() {
  return (
    <section className="povijest" id="povijest" aria-labelledby="povijest-naslov">
      <div className="omot povijest__omot">
        <header className="povijest__glava">
          <h2 className="povijest__naslov" id="povijest-naslov" data-p="naslov">
            <span>Od</span> 1938.
          </h2>
          <p className="povijest__uvod" data-p="gore">
            Najvažniji trenuci kluba od osnutka.
          </p>
        </header>
        <ol className="prekretnice">
          {PREKRETNICE.map((p) => (
            <li key={p.godina} className="prekretnica">
              <span className="prekretnica__god" aria-hidden>
                {p.godina}
              </span>
              <div className="prekretnica__tekst" data-p="gore">
                <h3>
                  <span className="sr">{p.godina}. </span>
                  {p.naslov}
                </h3>
                <p>{p.tekst}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="omot">
        <div className="citat">
          <p data-p="gore">
            Iz naše škole izašli su <strong>Šitum</strong> i <strong>Graf</strong>.
          </p>
        </div>
      </div>
    </section>
  );
}
