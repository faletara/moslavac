import Image from "next/image";
import Gumb from "@/components/home/Gumb";
import { KLUB } from "@/lib/club";

const STUPCI = [
  {
    naslov: "Utakmice",
    poveznice: [
      { href: "#utakmice", label: "Rezultati i raspored" },
      { href: "#tablica", label: "Tablica" },
    ],
  },
  {
    naslov: "Klub",
    poveznice: [
      { href: "#povijest", label: "Povijest" },
      { href: "#skola", label: "Škola nogometa" },
    ],
  },
  {
    naslov: "Navijači",
    poveznice: [
      { href: "#navijaci", label: "Lunatics" },
      { href: "#shop", label: "Shop" },
    ],
  },
];

/**
 * Plavo podnožje: bijela kutija za upis u školu visi preko gornjeg ruba, ispod
 * nje stupci poveznica na sekcije početne.
 */
export default function Footer() {
  return (
    <footer className="ploha relative mt-[120px] px-(--rub) pt-px pb-8 tab:mt-[180px] tab:pt-0 tab:pb-10">
      <Image
        src="/grb-hd.png"
        alt=""
        width={506}
        height={512}
        sizes="96px"
        className="absolute top-10 left-10 hidden size-24 rounded-full bg-bijela p-1 tab:block"
      />
      <div className="relative -top-14 grid grid-cols-1 items-center gap-2 bg-bijela px-[18px] py-[22px] text-plava shadow-[inset_0_6px_0_var(--color-zuta),0_0_0_2px_var(--color-plava)] tab:-top-16 tab:ml-[calc(33%+20px)] tab:grid-cols-[1fr_auto] tab:gap-x-10 tab:px-8 tab:py-[26px]">
        <h2 className="tip-h4">Upiši dijete u školu nogometa</h2>
        <p className="text-[15px] leading-[22px] font-medium tab:col-start-1">
          Treniraju djeca od zagića (2018. i 2019.) naviše. Nazovi ili piši klubu.
        </p>
        <p className="flex flex-wrap gap-3 tab:col-start-2 tab:row-span-2 tab:row-start-1">
          <Gumb href={KLUB.mobitel.href}>Nazovi {KLUB.mobitel.label}</Gumb>
          <Gumb href={`mailto:${KLUB.email}`} obrub>
            Piši na e-mail
          </Gumb>
        </p>
      </div>
      <nav
        aria-label="Podnožje"
        className="grid grid-cols-2 gap-6 tab:ml-[calc(33%+20px)] tab:grid-cols-4"
      >
        {STUPCI.map((stupac) => (
          <div key={stupac.naslov}>
            <h3 className="mb-2.5 text-[15px] leading-5 font-bold">{stupac.naslov}</h3>
            <ul>
              {stupac.poveznice.map((link) => (
                <li key={link.href} className="text-sm leading-10 tab:leading-7">
                  <a href={link.href} className="hover:text-zuta">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h3 className="mb-2.5 text-[15px] leading-5 font-bold">Kontakt</h3>
          <ul className="text-sm leading-10 tab:leading-7">
            <li>{KLUB.adresa}</li>
            <li>{KLUB.posta}</li>
            <li>
              <a href={KLUB.telefon.href} className="hover:text-zuta">
                {KLUB.telefon.label}
              </a>
            </li>
          </ul>
        </div>
      </nav>
      <div className="mt-14 flex flex-col flex-wrap items-baseline justify-between gap-3 border-t border-bijela/35 pt-5 text-[13px] leading-5 tab:ml-[calc(33%+20px)] tab:flex-row">
        <p className="tip-h4">Vrapče od 1938.</p>
        <p>© {new Date().getFullYear()}. NK Vrapče · Podaci o utakmicama: HNS</p>
      </div>
    </footer>
  );
}
