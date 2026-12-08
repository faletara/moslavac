import { describe, expect, it } from "vitest";
import type { Match, Team } from "@/types/hns";
import { computeSeasonStats } from "./seasonStats";

const US = 592;

function team(id: number, name: string): Team {
  return { id, name } as Team;
}

const VRAPCE = team(US, "NK Vrapče");

let day = 0;

/** Utakmica u kojoj igramo; `[mi, oni]` iz našeg kuta. */
function match(
  round: number,
  opponent: Team,
  where: "doma" | "van",
  [mi, oni]: [number, number],
  liveStatus: Match["liveStatus"] = "PLAYED",
): Match {
  day += 1;
  const doma = where === "doma";

  return {
    id: round,
    round: String(round),
    homeTeam: doma ? VRAPCE : opponent,
    awayTeam: doma ? opponent : VRAPCE,
    score: {
      home: { current: doma ? mi : oni },
      away: { current: doma ? oni : mi },
    },
    liveStatus,
    kickoffAtUtcMs: Date.UTC(2026, 7, day),
  } as Match;
}

const SAMOBOR = team(685, "NK Samobor");
const BISTRA = team(1199, "NK Bistra");
const ZAGOREC = team(737, "NK Zagorec (Kr)");
const TIGAR = team(1292, "GNK Tigar Sveta Nedelja");
const TRESNJEVKA = team(591, "NK Trešnjevka");
const KURILOVEC = team(1301, "NK Kurilovec");

/** Jesen 2026. skraćena na osam kola, poslana izmiješano. */
const JESEN = [
  match(8, TRESNJEVKA, "van", [3, 1]),
  match(1, ZAGOREC, "van", [4, 2]),
  match(2, SAMOBOR, "doma", [2, 0]),
  match(3, BISTRA, "van", [4, 0]),
  match(4, TIGAR, "van", [1, 3]),
  match(5, KURILOVEC, "doma", [1, 1]),
  match(6, team(639, "NK Maksimir"), "doma", [1, 1]),
  match(7, team(617, "NK Ponikve"), "van", [0, 1]),
];

describe("computeSeasonStats", () => {
  const stats = computeSeasonStats(JESEN, US);

  it("broji pobjede, neriješene, poraze, golove i bodove", () => {
    expect(stats).toMatchObject({
      played: 8,
      wins: 4,
      draws: 2,
      losses: 2,
      goalsFor: 16,
      goalsAgainst: 9,
      points: 14,
    });
  });

  it("slaže utakmice po vremenu, pa je zadnja najnovija", () => {
    expect(stats.matches.map((m) => m.round)).toEqual([8, 1, 2, 3, 4, 5, 6, 7]);
    expect(stats.last?.opponent?.name).toBe("NK Ponikve");
  });

  it("dijeli doma i u gostima", () => {
    expect(stats.home).toEqual({ played: 3, wins: 1, draws: 2, losses: 0 });
    expect(stats.away).toEqual({ played: 5, wins: 3, draws: 0, losses: 2 });
  });

  it("gleda rezultat iz našeg kuta i kad gostujemo", () => {
    const tresnjevka = stats.matches.find((m) => m.opponent?.id === TRESNJEVKA.id);

    expect(tresnjevka).toMatchObject({ isHome: false, goalsFor: 3, goalsAgainst: 1, outcome: "W" });
  });

  it("najveća pobjeda je najveća razlika, a kod iste razlike više golova", () => {
    expect(stats.biggestWin?.opponent?.name).toBe("NK Bistra");

    const isti = computeSeasonStats(
      [match(1, SAMOBOR, "doma", [2, 0]), match(2, ZAGOREC, "van", [4, 2])],
      US,
    );

    expect(isti.biggestWin?.opponent?.name).toBe("NK Zagorec (Kr)");
  });

  it("preskače neodigrane utakmice i utakmice drugih momčadi", () => {
    const tudja = { ...match(9, SAMOBOR, "doma", [1, 0]), homeTeam: BISTRA } as Match;
    const zakazana = match(10, KURILOVEC, "doma", [0, 0], "SCHEDULED");

    expect(computeSeasonStats([...JESEN, tudja, zakazana], US).played).toBe(8);
  });

  it("prazna sezona nema zadnje ni najveće pobjede", () => {
    expect(computeSeasonStats([], US)).toMatchObject({
      played: 0,
      points: 0,
      last: null,
      biggestWin: null,
    });
  });
});
