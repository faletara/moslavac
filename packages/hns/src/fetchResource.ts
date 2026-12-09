import "server-only";
import { tenantSlug } from "@/lib/payload/getTenant";
import { getHnsTeamId, resolveTransport } from "./client";
import { HnsHttpError } from "./context";
import { anyList, bareList, pagedList, pagedListWithSize } from "./schemas";
import type { JsonValue } from "@/types/json";

// The deep HNS data-fetch module. Every fetcher is a thin declaration over
// `hnsList` / `hnsResource`; the shared shape (teamId lookup → teamIdFilter
// append → cache tag → transport → unwrap → error contract) lives here once.
// The transport is a seam (see context.ts): HTTP in prod, a fake in tests.

/**
 * Per-call cache options every page-facing HNS fetcher accepts. `revalidate`
 * overrides the fetcher's default TTL (seconds), so a page can align its HNS
 * fetches with its own `revalidate` — Next uses the shortest of the two.
 */
export interface HnsCacheOptions {
  revalidate?: number;
}

interface HnsSpec {
  /** Builds the endpoint. The own-team id is injected for in-path use. */
  path: (teamId: string) => string;
  /** Cache-tag suffix; the full tag is `hns-${tenantSlug}-${tag}`. Omit → no tag. */
  tag?: string;
  revalidate: number;
  /** Append `teamIdFilter=<own teamId>` to the query. Defaults to true. */
  teamFilter?: boolean;
}

/**
 * Poruka greške s uzrokom. Node `fetch` mrežni kvar javlja samo kao
 * "fetch failed", a pravi razlog (ENOTFOUND, ECONNRESET…) stoji u `cause`.
 */
function describeError(err: Error): string {
  const cause = err.cause instanceof Error ? err.cause : null;

  if (!cause) return err.message;

  const code = "code" in cause ? ` ${String(cause.code)}` : "";

  return `${err.message}:${code} ${cause.message}`;
}

/**
 * Runs the query and reports whether it succeeded, separately from the payload.
 * `ok: false` means the transport threw (network/HTTP error) — distinct from a
 * successful fetch that simply returned no data. Callers that must not present a
 * failure as "empty" (e.g. the fixtures page) branch on `ok`.
 */
async function runHnsQuery<T>(
  spec: HnsSpec,
): Promise<{ data: T | null; ok: boolean; notFound?: boolean; error?: string }> {
  const teamId = await getHnsTeamId();
  let endpoint = spec.path(teamId);

  if (spec.teamFilter !== false) {
    endpoint += (endpoint.includes("?") ? "&" : "?") + `teamIdFilter=${teamId}`;
  }

  const tags = spec.tag ? [`hns-${tenantSlug}-${spec.tag}`] : undefined;

  try {
    const raw = await resolveTransport()(endpoint, {
      revalidate: spec.revalidate,
      tags,
    });

    // SAFETY: oblik stavke propisuje HNS-ova OpenAPI specifikacija, iz koje je
    // generiran `hns.openapi.ts`; ovdje se raščlanjuje samo ovojnica.
    return { data: raw as T, ok: true };
  } catch (err) {
    console.error(`hnsFetch failed: ${endpoint}`, err);

    const notFound = err instanceof HnsHttpError && err.status === 404;

    return {
      data: null,
      ok: false,
      notFound,
      error: err instanceof Error ? describeError(err) : String(err),
    };
  }
}

async function hnsQuery<T>(spec: HnsSpec): Promise<T | null> {
  return (await runHnsQuery<T>(spec)).data;
}

/**
 * Raščlani tijelo u niz stavki. `paginated` bira očekivanu ovojnicu; kada je
 * izostavljen, prihvaćaju se obje.
 */
function unwrapList<T>(data: JsonValue, paginated?: boolean): T[] {
  if (data === null || data === undefined) return [];

  const schema =
    paginated === true ? pagedList : paginated === false ? bareList : anyList;

  const parsed = schema.safeParse(data);

  if (!parsed.success) {
    console.error("hns: neočekivan oblik liste", parsed.error.issues);

    return [];
  }

  // SAFETY: oblik stavke propisuje HNS-ova OpenAPI specifikacija, iz koje je
  // generiran `hns.openapi.ts`; ovdje se raščlanjuje samo ovojnica.
  return parsed.data as T[];
}

/** Fetch a single HNS resource. Resilient: returns null on error. */
export function hnsResource<T>(spec: HnsSpec): Promise<T | null> {
  return hnsQuery<T>(spec);
}

/**
 * Fetch an HNS list and unwrap it. Resilient: returns [] on error/empty.
 * `paginated: true` unwraps the `{ result }` envelope; otherwise the body is
 * treated as the array itself.
 */
export async function hnsList<T>(
  spec: HnsSpec & { paginated?: boolean },
): Promise<T[]> {
  const raw = await hnsQuery<JsonValue>(spec);

  return unwrapList<T>(raw, spec.paginated);
}

/**
 * Kao `hnsResource`, ali javlja i je li sam dohvat uspio, pa se resurs koji ne
 * postoji (`ok: true`, `data: null`) razlikuje od neuspjelog dohvata. HNS na
 * nepostojeći resurs odgovara s 404, a to je "ne postoji", ne kvar.
 */
export async function hnsResourceResult<T>(
  spec: HnsSpec,
): Promise<{ data: T | null; ok: boolean }> {
  const { data, ok, notFound } = await runHnsQuery<T>(spec);

  return { data, ok: ok || notFound === true };
}

/**
 * Like `hnsList`, but also reports whether the fetch itself succeeded so callers
 * can tell "HNS failed" apart from "HNS returned nothing". `error` nosi poruku
 * transporta (npr. HTTP status) kad dohvat padne.
 */
export async function hnsListResult<T>(
  spec: HnsSpec & { paginated?: boolean },
): Promise<{ data: T[]; ok: boolean; error?: string }> {
  const { data, ok, error } = await runHnsQuery<JsonValue>(spec);

  return { data: unwrapList<T>(data, spec.paginated), ok, error };
}

const MAX_PAGES = 20;

/**
 * Sve stranice paginiranog endpointa, od `page=1`. HNS-ov WAF blokira poziv bez
 * `page` i `pageSize`, a `page=0` je 400. Staje kad skupi `size` stavki iz
 * ovojnice ili dobije kratku stranicu. Ako bilo koja stranica padne, ili lista
 * ne stane u `MAX_PAGES` stranica, `ok` je `false`, a `data` prazan:
 * djelomična lista izgledala bi kao potpuna.
 */
export async function hnsPagedListResult<T>(
  spec: HnsSpec & { pageSize: number },
): Promise<{ data: T[]; ok: boolean; error?: string }> {
  const all: T[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, ok, error } = await runHnsQuery<JsonValue>({
      ...spec,
      path: (teamId) => {
        const base = spec.path(teamId);

        return `${base}${base.includes("?") ? "&" : "?"}page=${page}&pageSize=${spec.pageSize}`;
      },
    });

    if (!ok) return { data: [], ok: false, error };

    const parsed = pagedListWithSize.safeParse(data ?? {});

    if (!parsed.success) {
      console.error("hns: neočekivan oblik stranicirane liste", parsed.error.issues);

      return { data: [], ok: false, error: "neočekivan oblik odgovora" };
    }

    const { items, size } = parsed.data;

    // SAFETY: oblik stavke propisuje HNS-ova OpenAPI specifikacija, iz koje je
    // generiran `hns.openapi.ts`; ovdje se raščlanjuje samo ovojnica.
    all.push(...(items as T[]));

    if (items.length < spec.pageSize || (size != null && all.length >= size)) {
      return { data: all, ok: true };
    }
  }

  // Sve stranice pune, a lista nije gotova: odrezana lista izgledala bi kao potpuna.
  const error = `lista je dulja od ${MAX_PAGES} stranica po ${spec.pageSize}`;

  console.error(`hns: ${error}: ${spec.path("<teamId>")}`);

  return { data: [], ok: false, error };
}
