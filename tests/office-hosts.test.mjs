import assert from "node:assert/strict";
import test from "node:test";
import { loadApp } from "./helpers/real-db.mjs";

const { app } = await loadApp("office-hosts", `
	export { officeRedirect } from "./src/lib/apps/office-hosts.ts";
`);

const APP_URL = "https://mail.example.com";
const ALIASES = JSON.stringify({
	"office.example.com": "/launch",
	"mail.office.example.com": "/inbox",
	"contacts.example.com": "/contacts",
	"calendar.example.com": "/calendar",
	"bookings.example.com": "/booking",
	"drive.example.com": "/drive",
	"calls.example.com": "/calls",
});
const redirect = (host, path = "/", search = "", spec = ALIASES) => {
	const target = app.officeRedirect(new URL(path + search, "https://" + host), APP_URL, spec);
	return target ? target.origin + target.pathname + target.search : null;
};

test("office hosts open their app on the canonical origin", () => {
	assert.equal(redirect("office.example.com"), "https://mail.example.com/launch");
	assert.equal(redirect("mail.office.example.com"), "https://mail.example.com/inbox");
	assert.equal(redirect("contacts.example.com"), "https://mail.example.com/contacts");
	assert.equal(redirect("calendar.example.com"), "https://mail.example.com/calendar");
	assert.equal(redirect("bookings.example.com"), "https://mail.example.com/booking");
	assert.equal(redirect("drive.example.com"), "https://mail.example.com/drive");
	assert.equal(redirect("calls.example.com"), "https://mail.example.com/calls");
});

test("deep links keep their path and query", () => {
	assert.equal(
		redirect("calendar.example.com", "/calendar/2026/12", "?view=week"),
		"https://mail.example.com/calendar/2026/12?view=week",
	);
	assert.equal(
		redirect("office.example.com", "/settings/account"),
		"https://mail.example.com/settings/account",
	);
});

test("the canonical host and unconfigured hosts are left alone", () => {
	assert.equal(redirect("mail.example.com"), null);
	assert.equal(redirect("example.com"), null);
	assert.equal(redirect("example.org"), null);
	assert.equal(redirect("office.example.org"), null);
});

test("a missing or invalid configuration disables forwarding", () => {
	const url = new URL("https://office.example.com/");
	assert.equal(app.officeRedirect(url, undefined, ALIASES), null);
	assert.equal(app.officeRedirect(url, "", ALIASES), null);
	assert.equal(app.officeRedirect(url, "not a url", ALIASES), null);
	assert.equal(app.officeRedirect(url, APP_URL, undefined), null);
	assert.equal(app.officeRedirect(url, APP_URL, "not json"), null);
	assert.equal(app.officeRedirect(url, APP_URL, "[]"), null);
	assert.equal(app.officeRedirect(url, APP_URL, JSON.stringify({ "office.example.com": "launch" })), null);
});
