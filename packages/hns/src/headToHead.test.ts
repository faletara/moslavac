import { describe, expect, it } from "vitest";
import { runWithHnsContext } from "./context";
import type { HnsTransport } from "./context";
import { HnsHttpError } from "./context";
import { fetchHeadToHeadResult } from "./headToHead";
import maksimir from "./fixtures/h2h-seniori-vs-maksimir.json";

const ctx = (transport: HnsTransport) => ({
  transport,
  teamId: "592",
  apiKey: "test-key",
});

describe("fetchHeadToHeadResult", () => {
  it("vraća međusobne utakmice i zbroj iz perspektive našeg kluba", async () => {
    const calls: string[] = [];

    const transport: HnsTransport = async (endpoint) => {
      calls.push(endpoint);

      return maksimir;
    };

    const { headToHead, ok } = await runWithHnsContext(ctx(transport), () =>
      fetchHeadToHeadResult({ matchId: 114648673 }),
    );

    expect(ok).toBe(true);
    expect(calls).toEqual([
      "/api/live/match/114648673/h2h/2?page=1&pageSize=100&teamIdFilter=592",
    ]);
    expect(headToHead.matches.map((m) => [m.id, m.teamSide, m.teamResult])).toEqual([
      [114648673, "home", "D"],
      [100583186, "away", "L"],
      [100583066, "home", "W"],
      [90477971, "away", "L"],
      [89040465, "away", "W"],
    ]);
    expect(headToHead.summary).toEqual({
      played: 5,
      wins: 2,
      draws: 1,
      losses: 2,
      goalsFor: 7,
      goalsAgainst: 10,
    });
  });

  it("prazan odgovor je uspješan dohvat bez susreta", async () => {
    const transport: HnsTransport = async () => ({ result: [], size: 0 });

    const result = await runWithHnsContext(ctx(transport), () =>
      fetchHeadToHeadResult({ matchId: 1 }),
    );

    expect(result).toEqual({
      ok: true,
      headToHead: {
        matches: [],
        summary: { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
      },
    });
  });

  it("greška HNS-a nije isto što i prazna povijest", async () => {
    const transport: HnsTransport = async (endpoint) => {
      throw new HnsHttpError(403, endpoint, "Forbidden");
    };

    const result = await runWithHnsContext(ctx(transport), () =>
      fetchHeadToHeadResult({ matchId: 1 }),
    );

    expect(result.ok).toBe(false);
    expect(result.headToHead.matches).toEqual([]);
  });

  it("neodigrane utakmice ne ulaze u zbroj, a duplikati se spajaju po id-ju", async () => {
    const [odigrana] = maksimir.result;
    const buduca = { ...odigrana, id: 5, liveStatus: "SCHEDULED", homeTeamResult: {}, awayTeamResult: {}, result: null };
    const transport: HnsTransport = async () => ({ result: [buduca, odigrana, odigrana], size: 3 });

    const { headToHead } = await runWithHnsContext(ctx(transport), () =>
      fetchHeadToHeadResult({ matchId: 5 }),
    );

    expect(headToHead.matches.map((m) => [m.id, m.teamResult])).toEqual([
      [5, null],
      [114648673, "D"],
    ]);
    expect(headToHead.summary).toMatchObject({ played: 1, draws: 1, goalsFor: 1, goalsAgainst: 1 });
  });

  it("dohvaća sljedeće stranice dok ne skupi sve što HNS javlja", async () => {
    const calls: string[] = [];
    const [jedna] = maksimir.result;

    const transport: HnsTransport = async (endpoint) => {
      calls.push(endpoint);
      const page = Number(new URL(endpoint, "http://x").searchParams.get("page"));

      const result = Array.from({ length: page === 1 ? 100 : 20 }, (_, i) => ({
        ...jedna,
        id: page * 1000 + i,
      }));

      return { result, size: 120 };
    };

    const { headToHead } = await runWithHnsContext(ctx(transport), () =>
      fetchHeadToHeadResult({ matchId: 7 }),
    );

    expect(headToHead.matches).toHaveLength(120);
    expect(calls).toEqual([
      "/api/live/match/7/h2h/2?page=1&pageSize=100&teamIdFilter=592",
      "/api/live/match/7/h2h/2?page=2&pageSize=100&teamIdFilter=592",
    ]);
  });
});
