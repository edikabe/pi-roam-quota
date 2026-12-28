import { failed, hidden, type Snapshot } from "./feed.ts";
import { interval } from "./preferences.ts";
// Session changes share only the sanitized CLI report. Never cache a Pi provider's authorization.
export function localCache(read: () => Promise<Snapshot>, now = Date.now) {
	let pending: Promise<Snapshot> | undefined;
	let expires = 0;
	return () => {
		if (!pending || now() >= expires) {
			// Coalesce simultaneous pages without masking the shortest one-minute refresh.
			expires = now() + 45000;
			pending = read()
				.then((value) => {
					const deadlines = value.rows.map((r) => r.reset).filter(Boolean);
					expires = Math.min(expires, ...deadlines);
					return value;
				})
				.catch(() => {
					expires = now() + 15000;
					return failed;
				});
		}
		return pending;
	};
}
export function route(read: () => Promise<Snapshot>, publish: (r: Snapshot) => void) {
	let seq = 0;
	let visible = false;
	return {
		stop() {
			seq++;
		},
		async change(enabled: boolean) {
			const id = ++seq;
			if (!enabled) {
				visible = false;
				publish(hidden);
				return;
			}
			if (!visible) publish({ at: 0, rows: [] });
			visible = true;
			const sample = await read();
			if (seq === id) publish(sample);
		},
	};
}

export function schedule(minutes: number, enabled: () => boolean, refresh: () => void) {
	const timer = setInterval(() => {
		if (enabled()) refresh();
	}, interval(minutes));
	return () => clearInterval(timer);
}
