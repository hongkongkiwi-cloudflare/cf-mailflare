import assert from "node:assert/strict";
import test from "node:test";
import { loadApp } from "./helpers/real-db.mjs";

const EXPORTS = `
	export { getLicenseEntitlements, getLicenseStatus } from "./src/lib/licenses/service.ts";
	export { getBranding, updateBranding } from "./src/lib/branding/service.ts";
	export { getMailboxAccessLevel, listAccessibleMailboxes } from "./src/lib/mailboxes/access.ts";
	export { isTeamMailboxSharingEnabled } from "./src/lib/mailboxes/access-utils.ts";
	export { coachMax, selfHosted, installationName, sourceUrl } from "./src/lib/edition.ts";
`;

const { app: communityApp, newDatabase: newCommunityDb } = await loadApp("edition-community", EXPORTS, {
	define: {
		__MAILFLARE_EDITION__: JSON.stringify("community"),
		__MAILFLARE_REVISION__: JSON.stringify("self-hosted"),
	},
});

const { app: coachMaxApp, newDatabase: newCoachMaxDb } = await loadApp("edition-coachmax", EXPORTS, {
	define: {
		__MAILFLARE_EDITION__: JSON.stringify("coachmax"),
		__MAILFLARE_REVISION__: JSON.stringify("deadbeef"),
	},
});

const SEED = `
	INSERT INTO users (id, email, password_hash, name, role, created_at) VALUES
		('admin', 'admin@example.com', 'hash', 'Admin', 'admin', 1),
		('member', 'member@example.com', 'hash', 'Member', 'user', 1),
		('outsider', 'outsider@example.com', 'hash', 'Outsider', 'user', 1);
	INSERT INTO domains (id, user_id, hostname, zone_id, status, created_at) VALUES
		('dom-1', 'admin', 'example.com', 'zone-1', 'active', 1);
	INSERT INTO mailboxes (id, user_id, domain_id, local_part, type, created_at) VALUES
		('mb-shared', 'admin', 'dom-1', 'shared', 'shared', 1),
		('mb-admin', 'admin', 'dom-1', 'admin', 'personal', 1);
	INSERT INTO mailbox_access (id, mailbox_id, user_id, permission, created_at) VALUES
		('acc-member', 'mb-shared', 'member', 'read_only', 1);
`;

test("community edition keeps commercial limits without an active license", async (t) => {
	assert.equal(communityApp.selfHosted, false);
	assert.equal(communityApp.coachMax, false);
	assert.equal(communityApp.installationName, "Mailflare");

	const { env, db } = await newCommunityDb(t, SEED);
	const entitlements = await communityApp.getLicenseEntitlements(env);
	assert.deepEqual(entitlements, {
		plan: "community",
		canCustomizeBranding: false,
		canManageAccounts: false,
		canShareMailboxes: false,
		accountSeatLimit: null,
		canForwardEmail: false,
	});
	assert.equal(await communityApp.isTeamMailboxSharingEnabled(db), false);
});

test("coachmax self-hosted edition unlocks features while keeping mailbox permissions and AGPL source link", async (t) => {
	assert.equal(coachMaxApp.selfHosted, true);
	assert.equal(coachMaxApp.coachMax, true);
	assert.equal(coachMaxApp.installationName, "CoachMax");
	assert.equal(coachMaxApp.sourceUrl, "https://github.com/hongkongkiwi/mailflare/tree/deadbeef");

	const { env, db } = await newCoachMaxDb(t, SEED);
	const status = await coachMaxApp.getLicenseStatus(env);
	assert.equal(status.active, false);

	const entitlements = await coachMaxApp.getLicenseEntitlements(env);
	assert.deepEqual(entitlements, {
		plan: "community",
		canCustomizeBranding: true,
		canManageAccounts: true,
		canShareMailboxes: true,
		accountSeatLimit: null,
		canForwardEmail: true,
	});
	assert.equal(await coachMaxApp.isTeamMailboxSharingEnabled(db), true);

	// Shared mailbox access still requires an explicit grant; uninvited users are denied.
	const memberAccess = await coachMaxApp.getMailboxAccessLevel(db, { id: "member", role: "user" }, "mb-shared");
	assert.equal(memberAccess?.canRead, true);
	assert.equal(memberAccess?.canSendAs, false);

	const outsiderShared = await coachMaxApp.getMailboxAccessLevel(db, { id: "outsider", role: "user" }, "mb-shared");
	assert.equal(outsiderShared, null);

	const outsiderPersonal = await coachMaxApp.getMailboxAccessLevel(db, { id: "outsider", role: "user" }, "mb-admin");
	assert.equal(outsiderPersonal, null);

	const outsiderMailboxes = await coachMaxApp.listAccessibleMailboxes(db, { id: "outsider", email: "outsider@example.com", role: "user" });
	assert.deepEqual(outsiderMailboxes, []);

	// Branding defaults to CoachMax when no custom name is saved, and honors custom names.
	const defaultBranding = await coachMaxApp.getBranding(env);
	assert.equal(defaultBranding.appName, "CoachMax");
	assert.equal(defaultBranding.canCustomizeBranding, true);

	await coachMaxApp.updateBranding(env, { appName: "Custom Mail" });
	const customBranding = await coachMaxApp.getBranding(env);
	assert.equal(customBranding.appName, "Custom Mail");
});
