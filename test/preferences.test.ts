import assert from "node:assert/strict";
import { test } from "node:test";
import { readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { display } from "../src/display.ts";
import { labels } from "../src/messages.ts";
import { defaults, preferences } from "../src/preferences.ts";
import { localCache, schedule } from "../src/relay.ts";
import { supported } from "../src/selection.ts";

test("safe defaults for missing, old or invalid settings; preserve valid extremes", () => {
	assert.deepEqual(defaults, { openai: true, codex: true, minutes: 5 });
	for (const minutes of [0, 31, 2.5, null, "3"])
		assert.deepEqual(readPreferenceValue(preferences, { version: 1, value: { ...defaults, minutes } }), defaults);
	for (const value of [null, {}, { ...defaults, openai: "no" }])
		assert.deepEqual(readPreferenceValue(preferences, { version: 1, value }), defaults);
	for (const minutes of [1, 30]) {
		const value = { openai: false, codex: false, minutes };
		assert.deepEqual(readPreferenceValue(preferences, { version: 1, value }), value);
		assert.deepEqual(readPreferenceValue(preferences, { version: 2, value }), defaults);
	}
});
test("each provider has an independent setting", () => {
	for (const openai of [true, false])
		for (const codex of [true, false]) {
			const enabled = { openai, codex };
			const check = (providerType: string) =>
				supported(`pi.providers.${providerType}`, { providerType, method: "oauth" }, true, enabled);
			assert.equal(check("openai"), openai);
			assert.equal(check("openai-codex"), codex);
		}
});
test("one minute polling respects disabled and cancelled schedules", (t) => {
	t.mock.timers.enable({ apis: ["setInterval"] });
	let calls = 0,
		on = true;
	const stop = schedule(
		1,
		() => on,
		() => calls++,
	);
	t.mock.timers.tick(59999);
	assert.equal(calls, 0);
	t.mock.timers.tick(1);
	assert.equal(calls, 1);
	on = false;
	t.mock.timers.tick(60000);
	assert.equal(calls, 1);
	on = true;
	t.mock.timers.tick(60000);
	assert.equal(calls, 2);
	stop();
	t.mock.timers.tick(60000);
	assert.equal(calls, 2);
});
test("cache cannot swallow the one minute refresh and long intervals do not give false stale errors", async () => {
	let now = 1000;
	let calls = 0;
	const report = { at: now, rows: [{ minutes: 300, used: 10, reset: 0 }] };
	const read = localCache(
		async () => {
			calls++;
			return report;
		},
		() => now,
	);
	await read();
	now += 60000;
	await read();
	assert.equal(calls, 2);
	assert.equal(display(report, "en", (k) => labels.en[k], now + 30 * 60000, 30).lines[0]?.remaining, 90);
	assert.equal(display(report, "en", (k) => labels.en[k], now + 30 * 60000, 1).title, labels.en.error);
});
