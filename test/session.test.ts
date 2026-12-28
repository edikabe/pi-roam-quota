import assert from "node:assert/strict";
import { test } from "node:test";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { active, supported } from "../src/selection.ts";

test("follow the main conversation, never a subagent or an ended session", () => {
	const model = { provider: ids.thing("first", ModelProvider), model: ids.model("a"), thinking: "off" } as const;
	const other = { ...model, provider: ids.thing("second", ModelProvider) };
	const main = ids.conversation("1");
	const settings = {
		known: true,
		ended: false,
		location: null,
		main,
		model,
		conversations: new Map([[ids.conversation("2"), { model: other }]]),
	} as const;
	assert.equal(active(settings), model);
	settings.conversations.set(main, { model: other });
	assert.equal(active(settings), other);
	assert.equal(active({ ...settings, ended: true }), null);
	assert.equal(active(undefined), null);
	assert.equal(active({ known: false, ended: true }), null);
});
for (const providerType of ["openai", "openai-codex"])
	test(`${providerType} subscription enables the local quota only with Use`, () => {
		const info = { providerType, method: "oauth" };
		const kind = `pi.providers.${providerType}`;
		assert.ok(supported(kind, info, true));
		assert.ok(!supported(kind, info, false));
		assert.ok(!supported(kind, { ...info, method: "api_key" }, true));
		assert.ok(!supported("custom", info, true));
		assert.ok(!supported(kind, { ...info, providerType: "other" }, true));
	});
test("other OAuth subscriptions are not Codex", () =>
	assert.ok(!supported("pi.providers.other", { providerType: "other", method: "oauth" }, true)));
