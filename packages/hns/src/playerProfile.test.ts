import { describe, expect, it } from "vitest";
import { HnsHttpError, runWithHnsContext } from "./context";
import type { HnsTransport } from "./context";
import { fetchPlayerAppearancesResult, fetchPlayerCompetitionRecordsResult } from "./players";
import statsSeniori from "./fixtures/player-stats-seniori.json";
import statsPioniri from "./fixtures/player-stats-pioniri.json";
import matchesSeniori from "./fixtures/player-matches-seniori.json";
import matchesPioniri from "./fixtures/player-matches-pioniri.json";

const ctx = (transport: HnsTransport) => ({
  transport,
  teamId: "592",
  apiKey: "test-key",
});

const failing: HnsTransport = async (endpoint) => {
  throw new HnsHttpError(500, endpoint, "Server Error");
};

describe("fetchPlayerCompetitionRecordsResult", () => {
  it("vraća po jedan zapis za svako natjecanje, bez filtra", async () => {
    const calls: string[] = [];

    const transport: HnsTransport = async (endpoint) => {
      calls.push(endpoint);

      return statsSeniori;
    };

    const { records, ok } = await runWithHnsContext(ctx(transport), () =>
      fetchPlayerCompetitionRecordsResult({ personId: 210819 }),
    );

    expect(ok).toBe(true);
    expect(calls).toEqual(["/api/live/player/210819/stats/592?teamIdFilter=592"]);
    expect(records.map((r) => r.competition?.id)).toEqual([114608014, 117231216, 100580402]);
    expect(records[0]).toMatchObject({
      matchesPlayed: 10,
      fullMatchesPlayed: 4,
      minutesPlayed: 675,
      goals: 0,
      redCards: 1,
      yellowCards: 0,
    });
  });

  it("minute koje HNS ne šalje ostaju null, ne 0", async () => {
    const transport: HnsTransport = async () => statsPioniri;

    const { records } = await runWithHnsContext(ctx(transport), () =>
      fetchPlayerCompetitionRecordsResult({ personId: 717382 }),
    );

    expect(records[0]).toMatchObject({
      competition: { id: 114507649 },
      matchesPlayed: 6,
      minutesPlayed: null,
    });
    expect(records[0]).not.toHaveProperty("assists");
  });

  it("prazan odgovor i greška se razlikuju", async () => {
    const empty = await runWithHnsContext(ctx(async () => []), () =>
      fetchPlayerCompetitionRecordsResult({ personId: 1 }),
    );

    const error = await runWithHnsContext(ctx(failing), () =>
      fetchPlayerCompetitionRecordsResult({ personId: 1 }),
    );

    expect(empty).toEqual({ records: [], ok: true });
    expect(error).toEqual({ records: [], ok: false });
  });
});

describe("fetchPlayerAppearancesResult", () => {
  it("vraća nastupe od prve stranice, s ishodom i stranom igrača", async () => {
    const calls: string[] = [];

    const transport: HnsTransport = async (endpoint) => {
      calls.push(endpoint);

      return matchesSeniori;
    };

    const { appearances, ok } = await runWithHnsContext(ctx(transport), () =>
      fetchPlayerAppearancesResult({ personId: 210819 }),
    );

    expect(ok).toBe(true);
    expect(calls).toEqual([
      "/api/live/player/210819/matches/paginated/592?page=1&pageSize=100&teamIdFilter=592",
    ]);
    expect(appearances).toHaveLength(2);
    expect(appearances[0]).toMatchObject({
      match: { id: 114648775, teamSide: "away", teamResult: "W", competition: { id: 114608014 } },
      minutesPlayed: 89,
      goals: 0,
      yellowCard: false,
      secondYellow: false,
      redCard: true,
    });
  });

  it("minute koje HNS ne šalje ostaju null", async () => {
    const transport: HnsTransport = async () => matchesPioniri;

    const { appearances } = await runWithHnsContext(ctx(transport), () =>
      fetchPlayerAppearancesResult({ personId: 717382 }),
    );

    expect(appearances[0]).toMatchObject({
      match: { id: 116096906, teamSide: "home", teamResult: "W" },
      minutesPlayed: null,
      goals: 0,
    });
    expect(appearances[0]).not.toHaveProperty("assists");
  });

  it("prazan odgovor i greška se razlikuju", async () => {
    const empty = await runWithHnsContext(ctx(async () => ({ result: [], size: 0 })), () =>
      fetchPlayerAppearancesResult({ personId: 1 }),
    );

    const error = await runWithHnsContext(ctx(failing), () =>
      fetchPlayerAppearancesResult({ personId: 1 }),
    );

    expect(empty).toEqual({ appearances: [], ok: true });
    expect(error).toEqual({ appearances: [], ok: false });
  });
});
