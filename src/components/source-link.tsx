import { coachMax, selfHosted, sourceUrl } from "@/lib/edition";

/** The CoachMax edition keeps the machine-readable licence link in the document head, not a button on every screen. */
export function SourceLink() {
	if (!selfHosted || coachMax) return null;
	return <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-medium text-accent underline underline-offset-2">Source code</a>;
}
