/**
 * Office hostnames forward to the CoachMax Mailflare app they belong to. The canonical app URL keeps one origin
 * for sessions, email links and CalDAV/CardDAV discovery; these hosts only save typing.
 *
 * `office.` opens the app launcher (the dashboard). The rest open their app's route.
 */
const APP_PATHS: Record<string, string> = {
	office: "/launch",
	"mail.office": "/inbox",
	contacts: "/contacts",
	calendar: "/calendar",
	bookings: "/booking",
	drive: "/drive",
	calls: "/calls",
};

/** The zone under the canonical app host: `mail.coachmax.training` → `coachmax.training`. */
function appZone(canonicalHost: string): string | null {
	return canonicalHost.startsWith("mail.") ? canonicalHost.slice("mail.".length) : null;
}

/**
 * Where an alias host should send this request, or null when the host is the canonical app or not an alias.
 * The root path opens the app's page; other paths and the query string are preserved so deep links still work.
 */
export function officeRedirect(url: URL, appUrl: string | undefined): URL | null {
	if (!appUrl) return null;
	let canonical: URL;
	try {
		canonical = new URL(appUrl);
	} catch {
		return null;
	}
	const zone = appZone(canonical.hostname);
	if (!zone || !url.hostname.endsWith("." + zone)) return null;
	const label = url.hostname.slice(0, -(zone.length + 1));
	const path = APP_PATHS[label];
	if (!path) return null;
	const target = new URL(canonical.origin);
	target.pathname = url.pathname === "/" ? path : url.pathname;
	target.search = url.search;
	return target;
}
