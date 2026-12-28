import { failed, hidden, type Snapshot } from "./feed.ts";
// Session changes share only the sanitized CLI report. Never cache a Pi provider's authorization.
export function localCache(read: () => Promise<Snapshot>, now = Date.now) {
	let pending: Promise<Snapshot> | undefined;
	let expires = 0;
	return () => {
		if (!pending || now() >= expires) {
			expires = now() + 240000;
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
	return {
		stop() {
			seq++;
		},
		async change(enabled: boolean) {
			const id = ++seq;
			if (!enabled) {
				publish(hidden);
				return;
			}
			publish({ at: 0, rows: [] });
			const sample = await read();
			if (seq === id) publish(sample);
		},
	};
}
