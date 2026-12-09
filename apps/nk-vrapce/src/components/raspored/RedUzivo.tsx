"use client";

import { useLiveMatch } from "@/components/ui/use-live-match";
import { uzivoUtakmica } from "@/lib/utakmica";
import type { LiveMatch, Match } from "@/types/hns";
import Red from "./Red";

/**
 * Red utakmice koja može biti uživo dok je HTML na CDN-u (`moguceUzivo`).
 * Stranica ostaje statična (ADR 0003): rezultat i minutu daje
 * `useLiveMatch`, koji rutu uživo zove samo u prozoru oko utakmice. Kreće od
 * podataka iz HTML-a, pa prvi prikaz odgovara serverskom.
 */
export default function RedUzivo({ m, svi, ourTeamId }: { m: Match & { id: number }; svi: boolean; ourTeamId: number }) {
  const pocetno: LiveMatch = {
    matchId: m.id,
    score: m.score,
    liveStatus: m.liveStatus,
    minute: m.minute,
    currentMinute: m.currentMinute,
    events: [],
    lineups: null,
  };
  const live = useLiveMatch(pocetno, m.kickoffAtUtcMs);

  return <Red m={uzivoUtakmica(m, live)} svi={svi} ourTeamId={ourTeamId} />;
}
