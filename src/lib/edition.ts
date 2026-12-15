// Set by the Worker build. Never derive capabilities from a request or a user setting.
declare const __MAILFLARE_EDITION__: "community" | "self-hosted" | "coachmax";
declare const __MAILFLARE_REVISION__: string;
const edition = typeof __MAILFLARE_EDITION__ === "undefined" ? "community" : __MAILFLARE_EDITION__;
export const coachMax = edition === "coachmax";
export const selfHosted = coachMax || edition === "self-hosted";
export const installationName = coachMax ? "CoachMax" : "Mailflare";
const revision = typeof __MAILFLARE_REVISION__ === "undefined" ? "self-hosted" : __MAILFLARE_REVISION__;
export const sourceUrl = "https://github.com/hongkongkiwi/mailflare/tree/" + revision;
