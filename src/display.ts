import type { Snapshot } from "./feed.ts";
import type { labels } from "./messages.ts";
import { defaults, interval } from "./preferences.ts";
export function ringColor(remaining: number) {
	return remaining <= 10 ? "#ed6269" : remaining <= 25 ? "#e6a438" : "#35b59a";
}
export function display(
	report: Snapshot,
	locale: string | undefined,
	t: (key: keyof typeof labels.en) => string,
	now: number,
	minutes: number = defaults.minutes,
) {
	const { at, rows } = report;
	if (at <= 0 || now - at > interval(minutes) * 2 || rows.some((r) => r.reset > 0 && r.reset <= now))
		return {
			title: t(at === 0 ? "loading" : "error"),
			lines: [{ text: at === 0 ? "Codex …" : "Codex —", remaining: null }],
		};
	const date = (n: number) =>
		new Date(n).toLocaleString(locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
	const lines = rows.map((r) => {
		const remaining = 100 - r.used;
		return {
			remaining,
			text: `${(remaining / 100).toLocaleString(locale, { style: "percent", maximumFractionDigits: 1 })} · ${t(r.minutes === 300 ? "short" : "week")}`,
		};
	});
	return {
		lines,
		title: [
			t("remaining"),
			t("cli"),
			...rows.map((r, i) => lines[i]?.text + (r.reset ? ` · ${t("reset")} : ${date(r.reset)}` : "")),
			`${t("updated")} : ${date(at)}`,
		].join("\n"),
	};
}
