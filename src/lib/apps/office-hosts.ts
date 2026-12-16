/**
 * Office hostnames forward to the app they belong to. The hostname → path map is deployment configuration
 * (`OFFICE_ALIASES`), not source code, so forks do not carry another installation's hostnames.
 *
 * The canonical app URL keeps one origin for sessions, email links and CalDAV/CardDAV discovery; these hosts
 * only save typing. A missing or invalid map disables forwarding.
 */
type AliasMap = Record<string, string>;

let cachedSpec: string | undefined;
let cachedMap: AliasMap | null = null;

function parseAliases(spec: string | undefined): AliasMap | null {
	if (!spec) return null;
	try {
		const parsed: unknown = JSON.parse(spec);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
		const entries = Object.entries(parsed);
		if (!entries.every(([host, path]) => host && typeof path === "string" && path.startsWith("/"))) return null;
		return Object.fromEntries(entries) as AliasMap;
	} catch {
		return null;
	}
}

function aliases(spec: string | undefined): AliasMap | null {
	if (spec !== cachedSpec) {
		cachedSpec = spec;
		cachedMap = parseAliases(spec);
	}
	return cachedMap;
}

/**
 * Where an alias host should send this request, or null when the host is not configured.
 * The root path opens the app's page; other paths and the query string are preserved so deep links still work.
 */
export function officeRedirect(url: URL, appUrl: string | undefined, spec: string | undefined): URL | null {
	if (!appUrl) return null;
	let canonical: URL;
	try {
		canonical = new URL(appUrl);
	} catch {
		return null;
	}
	const path = aliases(spec)?.[url.hostname];
	if (!path || url.hostname === canonical.hostname) return null;
	const target = new URL(canonical.origin);
	target.pathname = url.pathname === "/" ? path : url.pathname;
	target.search = url.search;
	return target;
}
