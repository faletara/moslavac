"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { pozuriSdk } from "@/components/sdk/lijeno";
import { Tabs, TabsList, TabsTab } from "@/components/sdk/tabs";
import { tabNakonOsvjezenja, type TabUtakmice } from "@/lib/utakmica";
import { useUzivo } from "./Uzivo";

const NAZIV_TABA: Record<TabUtakmice, string> = {
  najava: "Najava",
  tijek: "Tijek",
  postave: "Postave",
  tablica: "Tablica",
};

/**
 * Match centre ispod heroja: sticky traka (sažeti rezultat i tabovi) i
 * paneli (UI SDK Tabs). Paneli dolaze sa servera i svi su u HTML-u
 * (`keepMounted`), neaktivni s atributom `hidden`. Aktivni tab je u hashu.
 * Kad semafor heroja izađe ispod trake, traka pokaže grbove i rezultat.
 *
 * Unutar `Uzivo` tabovi prate rutu uživo: novi tab se pojavi, a zadani tab
 * novog stanja otvori se samo na prvi odgovor nakon učitavanja, dok navijač
 * sam nije izabrao tab. Svaki tab pamti svoju poziciju, pa se s Postava na
 * Tijek i natrag vraća tamo gdje je navijač stao.
 */
export default function Centar({
  tabovi: taboviServera,
  zadani: zadaniServera,
  traka: trakaServera,
  mini,
  strana,
  children,
}: {
  tabovi: TabUtakmice[];
  zadani: TabUtakmice;
  traka: boolean;
  mini: React.ReactNode;
  strana: React.ReactNode;
  children: React.ReactNode;
}) {
  const uzivo = useUzivo();
  const tabovi = uzivo?.tabovi.tabovi ?? taboviServera;
  const zadani = uzivo?.tabovi.zadani ?? zadaniServera;
  const traka = uzivo?.tabovi.traka ?? trakaServera;
  const [tab, setTab] = useState<TabUtakmice>(zadani);
  const [izabran, setIzabran] = useState(false);
  const [vidjeniOdgovor, setVidjeniOdgovor] = useState(uzivo?.live);
  const [sazeto, setSazeto] = useState(false);
  const trakaRef = useRef<HTMLDivElement>(null);
  const tijeloRef = useRef<HTMLDivElement>(null);
  const pozicije = useRef(new Map<TabUtakmice, number>());
  const povratak = useRef<number | null>(null);

  // Novi odgovor rute uživo: tab se mijenja samo prema `tabNakonOsvjezenja`.
  if (uzivo && uzivo.live !== vidjeniOdgovor) {
    setVidjeniOdgovor(uzivo.live);
    setTab(
      tabNakonOsvjezenja({
        tab,
        zadani,
        izabran,
        prviOdgovor: vidjeniOdgovor === uzivo.pocetno,
      }),
    );
  }

  useEffect(() => {
    const izHasha = () => {
      const h = window.location.hash.slice(1) as TabUtakmice;

      // Tranzicija: tabovi se možda još hidriraju (vidi `components/sdk/lijeno.tsx`).
      if (tabovi.includes(h)) {
        pozuriSdk();
        startTransition(() => {
          setTab(h);
          setIzabran(true);
        });
      }
    };

    izHasha();
    window.addEventListener("hashchange", izHasha);

    return () => window.removeEventListener("hashchange", izHasha);
  }, [tabovi]);

  useEffect(() => {
    const semafor = document.querySelector("[data-semafor]");
    const visina = trakaRef.current?.offsetHeight ?? 0;

    if (!semafor) return;

    const promatrac = new IntersectionObserver(
      ([u]) =>
        startTransition(() =>
          setSazeto(!u.isIntersecting && u.boundingClientRect.top < visina),
        ),
      { rootMargin: `-${visina}px 0px 0px 0px` },
    );

    promatrac.observe(semafor);

    return () => promatrac.disconnect();
  }, []);

  // Desni stupac je ljepljiv samo kad cijeli stane ispod trake; viši bi
  // ostao odrezan, pa se onda pomiče sa stranicom.
  useEffect(() => {
    const strana = tijeloRef.current?.querySelector<HTMLElement>(".strana");

    if (!strana) return;

    const provjeri = () => {
      const css = getComputedStyle(document.documentElement);
      const px = (ime: string) => parseFloat(css.getPropertyValue(ime)) || 0;
      const slobodno =
        window.innerHeight - px("--mini") - px("--tabovi-h") - 48;

      strana.toggleAttribute("data-stane", strana.offsetHeight <= slobodno);
    };
    const promatrac = new ResizeObserver(provjeri);

    promatrac.observe(strana);
    window.addEventListener("resize", provjeri);

    return () => {
      promatrac.disconnect();
      window.removeEventListener("resize", provjeri);
    };
  }, []);

  const promijeni = useCallback(
    (novi: TabUtakmice | null) => {
      if (!novi) return;
      pozicije.current.set(tab, window.scrollY);
      povratak.current = pozicije.current.get(novi) ?? null;
      setTab(novi);
      setIzabran(true);
      window.history.replaceState(null, "", `#${novi}`);
    },
    [tab],
  );

  // Nakon promjene taba (kad je novi panel vidljiv) vrati njegovu poziciju.
  // Tab koji još nije otvaran usred dugog panela počinje ispod trake.
  useLayoutEffect(() => {
    const cilj = povratak.current;

    povratak.current = null;

    if (cilj != null) {
      window.scrollTo({ top: cilj });

      return;
    }

    const tijelo = tijeloRef.current;
    const visina = trakaRef.current?.offsetHeight ?? 0;

    if (!tijelo) return;

    const vrh = tijelo.getBoundingClientRect().top + window.scrollY - visina;

    if (window.scrollY > vrh) window.scrollTo({ top: vrh });
  }, [tab]);

  return (
    <Tabs
      value={tab}
      onValueChange={promijeni}
      className="centar"
      data-sazeto={sazeto ? "" : undefined}
    >
      <div className="traka" ref={trakaRef}>
        <div className="traka__mini" aria-hidden={!sazeto} inert={!sazeto}>
          {mini}
        </div>
        {traka && (
          <div className="traka__tabovi">
            <div className="omot mreza">
              <TabsList className="tabovi" aria-label="Dijelovi utakmice">
                {tabovi.map((t) => (
                  <TabsTab key={t} value={t} className="tabovi__tab">
                    {NAZIV_TABA[t]}
                  </TabsTab>
                ))}
              </TabsList>
            </div>
          </div>
        )}
      </div>
      <div className="omot mreza centar__tijelo" ref={tijeloRef}>
        <div className="centar__paneli">{children}</div>
        {strana}
      </div>
    </Tabs>
  );
}
