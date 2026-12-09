import "server-only";
import { getTenant } from "@/lib/payload/getTenant";
import { getActiveHnsContext, HnsHttpError } from "./context";
import type { HnsTransport } from "./context";

const HNS_API_BASE =
	process.env.HNS_API_BASE ?? "https://api-hns.analyticom.de";

/** Default production transport: the real HTTP call to the HNS API. */
export const httpTransport: HnsTransport = async (
	endpoint,
	{ revalidate, tags } = {},
) => {
	const ctx = getActiveHnsContext();
	const apiKey = ctx ? ctx.apiKey : (await getTenant()).hns.apiKey;
	const url = `${HNS_API_BASE}${endpoint}`;

	const init: RequestInit & { next?: unknown } = {
		headers: {
			API_KEY: apiKey,
			"Accept-Language": "hr",
			Accept: "application/json",
		},
	};

	if (ctx) {
		// Explicit-context callers (the CMS cron) want fresh data, have no
		// per-request Next cache to tag.
		init.cache = "no-store";
	} else {
		init.next = { revalidate, tags };
	}

	const response = await fetch(url, init);

	if (!response.ok) {
		throw new HnsHttpError(response.status, endpoint, response.statusText);
	}

	return response.json();
};

/** The transport in effect: an injected one (tests / CMS cron) or the HTTP default. */
export function resolveTransport(): HnsTransport {
	return getActiveHnsContext()?.transport ?? httpTransport;
}

export async function getHnsTeamId(): Promise<string> {
	const ctx = getActiveHnsContext();

	if (ctx) return ctx.teamId;

	return (await getTenant()).hns.teamId;
}

export async function getSeniorCompetitionFilter(): Promise<string | null> {
	const ctx = getActiveHnsContext();

	if (ctx) return ctx.seniorCompetitionFilter ?? null;

	return (await getTenant()).hns.seniorCompetitionFilter ?? null;
}

function currentSeasonStartYear(): number {
	const now = new Date();
	const year = now.getFullYear();
	const month = now.getMonth() + 1;

	return month >= 8 ? year : year - 1;
}

export function currentSeasonTag(): string {
	const startYear = currentSeasonStartYear();
	const pad = (n: number) => String(n % 100).padStart(2, "0");

	return `${pad(startYear)}/${pad(startYear + 1)}`;
}

/**
 * Nosi li naziv natjecanja tekuću sezonu. HNS je piše na više načina:
 * "26/27", "26./27." i "2026./2027.".
 */
export function isCurrentSeasonName(name: string): boolean {
	const m = name.match(/(\d{4}|\d{2})\.?\/(\d{4}|\d{2})\.?/);

	if (!m) return false;

	const start = Number(m[1]) % 100;
	const end = Number(m[2]) % 100;

	return (start + 1) % 100 === end && start === currentSeasonStartYear() % 100;
}
