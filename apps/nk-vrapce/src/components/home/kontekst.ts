import { formatDanKratko } from "../../lib/format";
import { nazivNatjecanja } from "../../lib/natjecanje";
import type { Match } from "@/types/hns";

const OZNAKA = { zadnja: "Zadnja", sljedeca: "Sljedeća" } as const;

/**
 * Stavke mono retka iznad semafora heroja: koja je ovo utakmica ("Zadnja ·
 * Seniori · Sub 28. 11. · Treća NL Centar"). Najava dan nosi velikim slovima ispod
 * semafora, pa ga ovdje nema.
 */
export function kontekstHeroja(vrsta: keyof typeof OZNAKA, match: Match): string[] {
  const ms = match.kickoffAtUtcMs;

  return [
    OZNAKA[vrsta],
    "Seniori",
    vrsta === "zadnja" && ms != null ? formatDanKratko(ms) : null,
    match.competition ? nazivNatjecanja(match.competition).naziv : null,
  ].filter((s): s is string => Boolean(s));
}
