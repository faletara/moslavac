import { describe, expect, it, vi } from "vitest";
import { runWithPayloadContext } from "./context";
import type { PayloadFetchOptions, PayloadTransport } from "./context";
import { z } from "zod";
import { adaptRoster, fetchRoster, rosterSchema } from "./getRoster";

/** Dokument kakav Payload vraća po žici, prije raščlanjivanja. */
type WireRoster = z.input<typeof rosterSchema>;

const raw = (over: Partial<WireRoster> = {}): WireRoster => ({
  id: 1,
  displayName: "Ivan Horvat",
  personId: 99,
  position: "vratar",
  displayOrder: 3,
  jerseyNumber: 1,
  captain: true,
  photo: { id: 7, url: "/ivan.jpg", alt: "" },
  ...over,
});

const parsed = (over: Partial<WireRoster> = {}) => rosterSchema.parse(raw(over));

function pageOf(docs: unknown[]) {
  return {
    docs,
    totalDocs: docs.length,
    totalPages: 1,
    page: 1,
    limit: docs.length,
    hasNextPage: false,
    hasPrevPage: false,
    nextPage: null,
    prevPage: null,
  };
}

describe("adaptRoster", () => {
  it("normalises an unpopulated (numeric) photo relation to null", () => {
    const entry = adaptRoster(
      parsed({ photo: 7, jerseyNumber: null, captain: null, displayOrder: null }),
    );

    expect(entry.photo).toBeNull();
    expect(entry.jerseyNumber).toBeNull();
    expect(entry.captain).toBe(false);
    expect(entry.displayOrder).toBe(0);
  });

  it("keeps a populated photo object", () => {
    expect(adaptRoster(parsed()).photo).toEqual({
      id: 7,
      url: "/ivan.jpg",
      cardUrl: "/ivan.jpg",
      heroUrl: "/ivan.jpg",
      alt: "",
      width: null,
      height: null,
    });
  });
});

describe("fetchRoster", () => {
  it("is authenticated, revalidates daily, tags roster-<slug>", async () => {
    const calls: { path: string; opts?: PayloadFetchOptions }[] = [];

    const transport: PayloadTransport = async (path, opts) => {
      calls.push({ path, opts });

      return pageOf([raw()]);
    };

    const res = await runWithPayloadContext(
      { transport, tenantSlug: "moslavac" },
      () => fetchRoster(),
    );

    expect(res).toHaveLength(1);
    expect(decodeURIComponent(calls[0]!.path)).toContain("/roster?");
    expect(calls[0]!.opts?.authenticated).toBe(true);
    expect(calls[0]!.opts?.next?.revalidate).toBe(86_400);
    expect(calls[0]!.opts?.next?.tags).toEqual(["roster-moslavac"]);
  });

  it("neuspjeh CMS-a: zadano prazan popis, a uz throwOnError greška, da se ne prikaže kao prazan kadar", async () => {
    const transport: PayloadTransport = async () => {
      throw new Error("CMS 500");
    };
    const ctx = { transport, tenantSlug: "moslavac" };
    const greska = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runWithPayloadContext(ctx, () => fetchRoster())).resolves.toEqual([]);
    await expect(runWithPayloadContext(ctx, () => fetchRoster({ throwOnError: true }))).rejects.toThrow("CMS 500");
    greska.mockRestore();
  });
});
