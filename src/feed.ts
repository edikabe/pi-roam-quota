import { arr, bool, num, obj, Server, Session, SessionId, type Static } from "@earendil-works/pi-roam/v1";
import { quotaPlugin as quota } from "./plugin.ts";
import { fields, providers } from "./preferences.ts";

export const Report = obj({
	at: num(),
	rows: arr(obj({ minutes: num(), used: num(), reset: num() })),
});
export type Snapshot = Static<typeof Report>;
export const Feed = quota.remote("session-usage", {
	version: 5,
	params: { session: SessionId, ...fields },
	hostAddress: () => Server(),
	admission: obj({}),
	state: { report: Report },
	methods: {},
});
export const WorkerFeed = quota.remote("worker-usage", {
	version: 5,
	params: { session: SessionId, ...providers },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	state: { enabled: bool() },
	methods: {},
});
export const hidden: Snapshot = { at: -2, rows: [] };
export const failed: Snapshot = { at: -1, rows: [] };
