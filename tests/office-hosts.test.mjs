import assert from "node:assert/strict";
import test from "node:test";
import { loadApp } from "./helpers/real-db.mjs";

const { app } = await loadApp("office-hosts", `
	export { officeRedirect } from "./src/lib/apps/office-hosts.ts";
`);

const APP_URL = "https://mail.coachmax.training";
const redirect = (host, path = "/", search = "") => {
	const target = app.officeRedirect(new URL(path + search, "https://" + host), APP_URL);
	return target ? target.origin + target.pathname + target.search : null;
};

test("office hosts open their app on the canonical origin", () => {
	assert.equal(redirect("office.coachmax.training"), "https://mail.coachmax.training/launch");
	assert.equal(redirect("mail.office.coachmax.training"), "https://mail.coachmax.training/inbox");
	assert.equal(redirect("contacts.coachmax.training"), "https://mail.coachmax.training/contacts");
	assert.equal(redirect("calendar.coachmax.training"), "https://mail.coachmax.training/calendar");
	assert.equal(redirect("bookings.coachmax.training"), "https://mail.coachmax.training/booking");
	assert.equal(redirect("drive.coachmax.training"), "https://mail.coachmax.training/drive");
	assert.equal(redirect("calls.coachmax.training"), "https://mail.coachmax.training/calls");
});

test("deep links keep their path and query", () => {
	assert.equal(
		redirect("calendar.coachmax.training", "/calendar/2026/12", "?view=week"),
		"https://mail.coachmax.training/calendar/2026/12?view=week",
	);
	assert.equal(
		redirect("office.coachmax.training", "/settings/account"),
		"https://mail.coachmax.training/settings/account",
	);
});

test("the canonical host and unrelated hosts are left alone", () => {
	assert.equal(redirect("mail.coachmax.training"), null);
	assert.equal(redirect("coachmax.training"), null);
	assert.equal(redirect("example.org"), null);
	assert.equal(redirect("office.example.org"), null);
});

test("a missing or invalid APP_URL disables forwarding", () => {
	const url = new URL("https://office.coachmax.training/");
	assert.equal(app.officeRedirect(url, undefined), null);
	assert.equal(app.officeRedirect(url, ""), null);
	assert.equal(app.officeRedirect(url, "not a url"), null);
});
