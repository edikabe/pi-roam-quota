import assert from "node:assert/strict";
import { test } from "node:test";
import { display, ringColor } from "../src/display.ts";
import { windows } from "../src/limits.ts";
import { labels } from "../src/messages.ts";

const now = 1800000000000;
const report = windows(
	{ rateLimits: { secondary: { windowDurationMins: 10080, usedPercent: 16, resetsAt: now / 1000 + 3600 } } },
	now,
);
test("catalog parity and localized display including live language changes", () => {
	assert.deepEqual(Object.keys(labels.en), Object.keys(labels.fr));
	for (const lang of ["en", "fr"] as const) {
		const l = labels[lang];
		for (const v of Object.values(l)) assert.equal(typeof v, "string");
		const view = display(report, lang, (k) => l[k], now);
		assert.ok(view.title.includes(l.reset));
		assert.equal(view.lines[0]?.text.replace(/\s/g, ""), lang === "en" ? "84%·7d" : "84%·7j");
		assert.equal(view.lines[0]?.remaining, 84);
	}
});
test("loading, stale and expired readings never show zero", () => {
	for (const [at, time] of [
		[0, now],
		[-1, now],
		[now, now + 600001],
		[now + 3600000, now + 3600000],
	] as const)
		assert.equal(
			display({ ...report, at }, "fr", (k) => labels.fr[k], time).title,
			at === 0 ? labels.fr.loading : labels.fr.error,
		);
});

test("ring thresholds, short window and unavailable state", () => {
	assert.deepEqual([100, 25.1, 25, 10.1, 10, 0].map(ringColor), [
		"#35b59a",
		"#35b59a",
		"#e6a438",
		"#e6a438",
		"#ed6269",
		"#ed6269",
	]);
	const short = display({ at: now, rows: [{ minutes: 300, used: 0, reset: 0 }] }, "en", (k) => labels.en[k], now);
	assert.deepEqual(
		display({ at: now, rows: [{ minutes: 300, used: 100, reset: 0 }] }, "en", (k) => labels.en[k], now).lines,
		[{ text: "0% · 5h", remaining: 0 }],
	);
	assert.deepEqual(short.lines, [{ text: "100% · 5h", remaining: 100 }]);
	assert.equal(display({ at: -1, rows: [] }, "en", (k) => labels.en[k], now).lines[0]?.remaining, null);
});
