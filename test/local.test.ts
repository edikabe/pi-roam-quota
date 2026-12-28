import assert from "node:assert/strict";
import { test } from "node:test";
import { executable } from "../src/app-server.ts";
import { display } from "../src/display.ts";
import { failed, hidden, type Snapshot } from "../src/feed.ts";
import { exchange, windows } from "../src/limits.ts";
import { labels } from "../src/messages.ts";
import { localCache, route } from "../src/relay.ts";

const now = 1800000000000;
const weekly = { windowDurationMins: 10080, usedPercent: 18, resetsAt: now / 1000 + 60 };
const data = { rateLimits: { secondary: weekly } };
const sample = { at: now, rows: [{ minutes: 10080, used: 18, reset: now + 60000 }] };
test("unsupported CLI platforms fail closed", () => {
	assert.throws(() => executable("/tmp/test", "other", "arm64"));
	assert.throws(() => executable("/tmp/test", "darwin", "other"));
});
test("Codex bucket only, 5h before 7d, older response and malformed samples", () => {
	assert.deepEqual(windows(data, now), sample);
	assert.deepEqual(
		windows(
			{
				...data,
				rateLimitsByLimitId: { codex: { primary: weekly, secondary: { windowDurationMins: 300, usedPercent: 0 } } },
			},
			now,
		).rows,
		[{ minutes: 300, used: 0, reset: 0 }, ...sample.rows],
	);
	for (const v of [
		null,
		{},
		{ rateLimits: { ...data.rateLimits, limitId: "review" } },
		...[
			{ usedPercent: "3" },
			{ usedPercent: -1 },
			{ usedPercent: 101 },
			{ resetsAt: "invalid" },
			{ resetsAt: now / 1000 },
			{ windowDurationMins: 12 },
			{ resetsAt: 1 },
		].map((x) => ({
			rateLimits: { primary: { ...weekly, ...x } },
		})),
	])
		assert.throws(() => windows(v, now));
});
async function* lines(values: unknown[]) {
	for (const value of values) yield JSON.stringify(value);
}
const init = { id: 1, result: {} };
const account = { id: 2, result: { account: { type: "chatgpt", email: "private" } } };
test("RPC ignores notifications, reads quota only and excludes personal data", async () => {
	const sent: string[] = [];
	assert.deepEqual(
		await exchange(
			lines([init, { method: "event" }, account, { id: 3, result: data }]),
			(m) => sent.push(m),
			() => now,
		),
		sample,
	);
	assert.deepEqual(
		sent.map((s) => JSON.parse(s).method),
		["initialize", "initialized", "account/read", "account/rateLimits/read"],
	);
	assert.equal(JSON.parse(sent[2] ?? "").params.refreshToken, false);
});
test("RPC rejects EOF, missing or API-key login and errors", async () => {
	for (const values of [
		[],
		[init, { id: 2, result: { account: null } }],
		[init, { id: 2, result: { account: { type: "apiKey" } } }],
		[init, account, { id: 3, error: { message: "private" } }],
	])
		await assert.rejects(exchange(lines(values), () => {}));
});
test("cache coalesces tabs, expires at reset and retries failures", async () => {
	let time = now,
		calls = 0;
	const get = localCache(
		async () => {
			if (++calls === 2) throw Error();
			return sample;
		},
		() => time,
	);
	assert.equal(get(), get());
	assert.equal(await get(), sample);
	time += 60000;
	assert.equal(await get(), failed);
	time += 15000;
	await get();
	assert.equal(calls, 3);
});
test("a stale local answer cannot replace a different session, including after stop", async () => {
	const pending = Promise.withResolvers<Snapshot>();
	const events: Snapshot[] = [];
	const sink = route(
		() => pending.promise,
		(v) => events.push(v),
	);
	const first = sink.change(true);
	await sink.change(false);
	pending.resolve(sample);
	await first;
	assert.equal(events.at(-1), hidden);
	await sink.change(true);
	assert.deepEqual(events.at(-1), sample);
	const last = sink.change(true);
	sink.stop();
	await last;
	assert.equal(events.at(-1), sample);
});
test("source and failure name the local Codex account", () => {
	for (const lang of ["en", "fr"] as const) {
		const l = labels[lang];
		assert.ok(display(sample, lang, (k) => l[k], now).title.includes(l.cli));
		assert.equal(display(failed, lang, (k) => l[k], now).title, l.error);
	}
});
