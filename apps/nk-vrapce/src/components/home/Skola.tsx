import Image from "next/image";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/sdk/tabs";
import { KLUB } from "@/lib/club";
import type { Uzrast } from "@/lib/skola";

const kljuc = (ime: string) => ime.toLocaleLowerCase("hr").replace(/\s+/g, "-");

/**
 * Škola nogometa za roditelje, na bijeloj plohi: uzrasti su redovi (UI SDK Tabs,
 * okomito), a poziv na upis šalje mail koji već nosi odabrani uzrast i godišta.
 * Godišta dolaze iz tekuće sezone (`uzrasti` u lib/skola), pa se svake godine
 * pomaknu sama. Desno (na mobitelu iznad popisa) je fotka.
 */
export default function Skola({ uzrasti }: { uzrasti: Uzrast[] }) {
  return (
    <section className="skola" id="skola" aria-labelledby="skola-naslov">
      <div className="omot">
        <div className="skola__karta">
          <div className="skola__omot">
            <h2
              className="glava__naslov skola__naslov"
              id="skola-naslov"
              data-p="naslov"
            >
              Škola <em>nogometa</em>
            </h2>

            <figure className="skola__foto" data-p="skola-foto">
              <Image
                src="/skola.jpg"
                alt="Mlađa momčad Vrapča s trenerom ispred gola na turniru"
                width={1120}
                height={840}
                sizes="(min-width: 1000px) 640px, 100vw"
              />
            </figure>

            <Tabs
              defaultValue={kljuc(uzrasti[0].ime)}
              orientation="vertical"
              className="skola__upis"
            >
              <TabsList
                className="uzrasti"
                aria-label="Uzrasti po godištu"
                data-p="uzrasti"
              >
                {uzrasti.map(({ ime, godista: [a, b] }) => (
                  <TabsTab key={ime} value={kljuc(ime)} className="uzrast">
                    <span className="uzrast__ime">{ime}</span>
                    <span className="uzrast__god">
                      {a}. i {b}.
                    </span>
                  </TabsTab>
                ))}
              </TabsList>

              {uzrasti.map(({ ime, godista: [a, b] }) => (
                <TabsPanel key={ime} value={kljuc(ime)} className="odabrani">
                  <a className="gumb gumb--tinta" href={KLUB.mobitel.href}>
                    Nazovi {KLUB.mobitel.label}
                  </a>
                  <a
                    className="gumb gumb--obrub"
                    href={`mailto:${KLUB.email}?subject=${encodeURIComponent(`Upis u školu nogometa: ${ime} (${a}. i ${b}.)`)}`}
                  >
                    Pošalji upit na mail
                  </a>
                </TabsPanel>
              ))}
            </Tabs>
          </div>
        </div>
      </div>
    </section>
  );
}
