"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Tab = "vijest" | "galerija";

const TABOVI: Tab[] = ["vijest", "galerija"];

const NAZIV: Record<Tab, string> = { vijest: "Vijest", galerija: "Galerija" };

/**
 * Sticky traka VIJEST · GALERIJA ispod heroja članka, u jeziku tabova
 * utakmice. Postoji samo kad članak ima galeriju; paneli dolaze sa servera
 * i svi su u HTML-u (`forceMount`), CSS skriva neaktivni. Aktivni tab je u
 * hashu, pa i link `#galerija` iz teksta otvara galeriju.
 */
export default function TaboviClanka({ children }: { children: React.ReactNode }) {
  const [tab, setTab] = useState<Tab>("vijest");
  const trakaRef = useRef<HTMLDivElement>(null);

  const naVrh = useCallback(() => {
    const traka = trakaRef.current;

    if (!traka) return;

    const vrh = traka.getBoundingClientRect().top + window.scrollY;

    if (window.scrollY > vrh) window.scrollTo({ top: vrh });
  }, []);

  useEffect(() => {
    const izHasha = () => {
      const h = window.location.hash.slice(1);
      const novi = TABOVI.find((t) => t === h);

      if (!novi) return;
      setTab(novi);
      naVrh();
    };

    izHasha();
    window.addEventListener("hashchange", izHasha);

    return () => window.removeEventListener("hashchange", izHasha);
  }, [naVrh]);

  const promijeni = useCallback(
    (novi: string) => {
      const t = TABOVI.find((x) => x === novi);

      if (!t) return;
      setTab(t);
      window.history.replaceState(null, "", t === "vijest" ? window.location.pathname : `#${t}`);
      naVrh();
    },
    [naVrh],
  );

  return (
    <Tabs value={tab} onValueChange={promijeni} className="centar clanak__centar">
      <div className="traka" ref={trakaRef}>
        <div className="traka__tabovi">
          <div className="omot">
            <TabsList className="tabovi clanak__tabovi" aria-label="Dijelovi članka">
              {TABOVI.map((t) => (
                <TabsTrigger key={t} value={t} className="tabovi__tab">
                  {NAZIV[t]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </div>
      </div>
      {children}
    </Tabs>
  );
}
