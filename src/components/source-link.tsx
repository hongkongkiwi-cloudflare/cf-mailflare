import { selfHosted, sourceUrl } from "@/lib/edition";

export function SourceLink() {
	if (!selfHosted) return null;
	return <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-medium text-accent underline underline-offset-2">Source code</a>;
}
