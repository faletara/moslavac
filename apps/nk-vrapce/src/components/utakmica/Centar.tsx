"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TabUtakmice } from "@/lib/utakmica";

const NAZIV_TABA: Record<TabUtakmice, string> = {
  najava: "Najava",
  tijek: "Tijek",
  postave: "Postave",
  tablica: "Tablica",
};

/** Varijanta se čita iz adrese jednom; ne mijenja se bez nove stranice. */
const bezPretplate = () => () => {};

/**
 * Match centre ispod heroja: sticky traka (sažeti rezultat i tabovi) i
 * paneli. Paneli dolaze sa servera i svi su u HTML-u (`forceMount`); CSS
 * skriva neaktivne. Aktivni tab je u hashu. Kad semafor heroja izađe ispod
 * trake, traka pokaže grbove i rezultat.
 *
 * Prototip: `?varijanta=a` pokaže sve panele redom, bez tabova ("Zapisnik").
 */
export default function Centar({
  tabovi,
  zadani,
  traka,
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
  const [tab, setTab] = useState<TabUtakmice>(zadani);
  const [sazeto, setSazeto] = useState(false);
  const varijanta = useSyncExternalStore(
    bezPretplate,
    () =>
      new URLSearchParams(window.location.search).get("varijanta") === "a"
        ? "a"
        : "b",
    () => "b",
  );
  const trakaRef = useRef<HTMLDivElement>(null);
  const tijeloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const izHasha = () => {
      const h = window.location.hash.slice(1) as TabUtakmice;

      if (tabovi.includes(h)) setTab(h);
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
        setSazeto(!u.isIntersecting && u.boundingClientRect.top < visina),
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

  const promijeni = useCallback((novi: string) => {
    setTab(novi as TabUtakmice);
    window.history.replaceState(null, "", `#${novi}`);

    // Usred dugog panela novi tab počinje ispod trake, ne na istoj visini.
    const tijelo = tijeloRef.current;
    const visina = trakaRef.current?.offsetHeight ?? 0;

    if (!tijelo) return;

    const vrh = tijelo.getBoundingClientRect().top + window.scrollY - visina;

    if (window.scrollY > vrh) window.scrollTo({ top: vrh });
  }, []);

  return (
    <Tabs
      value={tab}
      onValueChange={promijeni}
      className="centar"
      data-sazeto={sazeto ? "" : undefined}
      data-varijanta={varijanta}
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
                  <TabsTrigger key={t} value={t} className="tabovi__tab">
                    {NAZIV_TABA[t]}
                  </TabsTrigger>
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
