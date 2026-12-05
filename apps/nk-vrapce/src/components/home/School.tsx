import Image from "next/image";
import { KLUB } from "@/lib/club";
import Gumb from "./Gumb";
import SectionHead from "./SectionHead";

/** Godišta po uzrastu za sezonu 2026./27. */
const UZRASTI = [
  { uzrast: "Zagići", godiste: "2018. i 2019." },
  { uzrast: "Limači", godiste: "2016. i 2017." },
  { uzrast: "Mlađi pioniri", godiste: "2014. i 2015." },
  { uzrast: "Pioniri", godiste: "2012. i 2013." },
  { uzrast: "Kadeti", godiste: "2010. i 2011." },
  { uzrast: "Juniori", godiste: "2008. i 2009." },
];

/** Škola nogometa: fotka na plavom bloku lijevo, uzrasti i upis desno. */
export default function School() {
  return (
    <section className="mt-20 px-(--rub) tab:mt-[120px]" id="skola" aria-labelledby="skola-naslov">
      <SectionHead label="Škola nogometa" title="Od zagića do juniora" titleId="skola-naslov" />
      <div className="mt-10 grid grid-cols-1 items-start gap-16 tab:mt-16 tab:grid-cols-[7fr_5fr] tab:gap-14">
        <figure className="relative">
          <span
            aria-hidden
            className="zrno-plava absolute top-[30px] -bottom-6 -left-4 w-20 tab:top-14 tab:-bottom-12 tab:left-[calc(var(--rub)*-1)] tab:w-[calc(var(--rub)+140px)]"
          />
          <Image
            src="/skola.jpg"
            alt="Zagići i limači NK Vrapče s trenerom ispred gola na turniru u Medulinu"
            width={1600}
            height={1200}
            sizes="(width >= 761px) 55vw, calc(100vw - 56px)"
            className="relative ml-6 aspect-[4/3] w-[calc(100%-24px)] object-cover object-[50%_45%] tab:ml-[60px] tab:w-[calc(100%-60px)]"
          />
          <figcaption className="relative mt-3.5 ml-20 text-[13px] leading-[18px] tab:ml-40">
            Zagići i limači na turniru u Medulinu, lipanj 2026.
          </figcaption>
        </figure>
        <div>
          <p className="max-w-[44ch] text-[17px] leading-[27px]">
            U ligama igra oko 18 naših momčadi. Pronađi uzrast po godini rođenja i
            nazovi klub za upis.
          </p>
          <table className="mt-6 w-full border-collapse text-[15px] leading-5 tabular-nums">
            <thead>
              <tr className="text-xs leading-4 font-bold tracking-[.04em] uppercase">
                <th className="border-b-2 border-crta pb-2 text-left">Uzrast</th>
                <th className="border-b-2 border-crta pb-2 text-right">Godište</th>
              </tr>
            </thead>
            <tbody>
              {UZRASTI.map((red) => (
                <tr key={red.uzrast}>
                  <td className="border-b border-plava/30 py-[9px] font-bold">{red.uzrast}</td>
                  <td className="border-b border-plava/30 py-[9px] text-right">{red.godiste}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-[26px] flex flex-wrap items-center gap-x-[22px] gap-y-3.5">
            <Gumb href={KLUB.mobitel.href}>Nazovi {KLUB.mobitel.label}</Gumb>
            <a className="poveznica" href={`mailto:${KLUB.email}`}>
              Piši na e-mail
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
