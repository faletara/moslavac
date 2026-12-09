"use client";

import { createContext, useContext, useDeferredValue, useMemo } from "react";
import { useLiveMatch } from "@/components/ui/use-live-match";
import {
  spojiTabove,
  stanjeUtakmice,
  taboviUtakmice,
  uzivoUtakmica,
  type StanjeUtakmice,
  type TaboviUtakmice,
} from "@/lib/utakmica";
import type { Lineups, LiveMatch, Match, MatchEvent } from "@/types/hns";

export interface UtakmicaUzivo {
  m: Match;
  stanje: StanjeUtakmice;
  dogadaji: MatchEvent[];
  postave: Lineups | null;
  tabovi: TaboviUtakmice;
  /** Zadnji odgovor rute; isti objekt kao `pocetno` dok ruta nije odgovorila. */
  live: LiveMatch;
  pocetno: LiveMatch;
}

const Kontekst = createContext<UtakmicaUzivo | null>(null);

/** Stanje utakmice uživo; `null` izvan `Uzivo` (komponenta tada crta svoje propove). */
export function useUzivo(): UtakmicaUzivo | null {
  return useContext(Kontekst);
}

/**
 * Stranica utakmice je statična (ADR 0003). Ovaj otok drži `LiveMatch` iz
 * `useLiveMatch`, koji rutu `/api/utakmice/[id]/uzivo` zove samo u prozoru
 * oko utakmice, i daje ga heroju, traci, tijeku, postavama i zapisniku.
 * Kreće od podataka s kojima je server renderirao HTML, pa prvi prikaz na
 * klijentu odgovara HTML-u.
 */
export default function Uzivo({
  m: sServera,
  pocetno,
  tabovi: taboviServera,
  children,
}: {
  m: Match;
  pocetno: LiveMatch;
  tabovi: TaboviUtakmice;
  children: React.ReactNode;
}) {
  // Odgođeno: novi odgovor ne smije stići u tabove dok se još hidriraju
  // (vidi `components/sdk/lijeno.tsx`).
  const live = useDeferredValue(useLiveMatch(pocetno, sServera.kickoffAtUtcMs));

  const vrijednost = useMemo((): UtakmicaUzivo => {
    const m = uzivoUtakmica(sServera, live);
    const stanje = stanjeUtakmice(m);
    const postave = live.lineups;
    const sad = taboviUtakmice({
      stanje,
      imaPostave: Boolean(
        postave?.home?.players.length || postave?.away?.players.length,
      ),
      imaTablicu: taboviServera.tabovi.includes("tablica"),
    });

    return {
      m,
      stanje,
      dogadaji: live.events,
      postave,
      tabovi:
        live === pocetno ? taboviServera : spojiTabove(taboviServera, sad),
      live,
      pocetno,
    };
  }, [sServera, live, pocetno, taboviServera]);

  return (
    <Kontekst.Provider value={vrijednost}>
      <article className="utakmica" data-stanje={vrijednost.stanje}>
        {children}
      </article>
    </Kontekst.Provider>
  );
}
