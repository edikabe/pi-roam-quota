import type { Snapshot } from "./feed.ts";

function record(value: unknown): Record<string, unknown> {
	return value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {};
}
// Prefer the named Codex bucket. Other product or review buckets are not interchangeable.
export function windows(result: unknown, now: number): Snapshot {
	const data = record(result);
	const byId = record(data.rateLimitsByLimitId);
	const bucket = record(byId.codex ?? data.rateLimits);
	if (bucket.limitId != null && bucket.limitId !== "codex") throw Error();
	const rows = [];
	const candidates = [record(bucket.primary), record(bucket.secondary)];
	for (const minutes of [300, 10080]) {
		for (const window of candidates) {
			const { usedPercent: used, resetsAt: epoch } = window;
			if (window.windowDurationMins !== minutes || typeof used !== "number" || !(used >= 0 && used <= 100)) continue;
			if (
				epoch != null &&
				(typeof epoch !== "number" || !Number.isSafeInteger(epoch) || epoch * 1000 <= now || epoch > 8640000000000)
			)
				continue;
			rows.push({ minutes, used, reset: typeof epoch === "number" ? epoch * 1000 : 0 });
			break;
		}
	}
	if (!rows.length) throw Error();
	return { at: now, rows };
}
export async function exchange(lines: AsyncIterator<string>, send: (message: string) => void, now = Date.now) {
	async function call(id: number, method: string, params?: object) {
		send(`${JSON.stringify({ id, method, params })}\n`);
		for (;;) {
			const next = await lines.next();
			if (next.done) throw Error();
			const packet = record(JSON.parse(next.value));
			if (packet.id !== id || packet.method) continue;
			if (packet.error || !packet.result) throw Error();
			return record(packet.result);
		}
	}
	await call(1, "initialize", { clientInfo: { name: "quota", title: "Codex Quota", version: "0.1.0" } });
	send('{"method":"initialized"}\n');
	const account = record((await call(2, "account/read", { refreshToken: false })).account);
	if (account.type !== "chatgpt" && account.type !== "chatgptAuthTokens") throw Error();
	return windows(await call(3, "account/rateLimits/read"), now());
}
