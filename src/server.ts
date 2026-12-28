import { pluginFile } from "@earendil-works/chord/plugins";
import { defineFacet, deny, SessionId, untilAborted } from "@earendil-works/pi-roam/v1";
import { admitOwner, callerKey, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { localUsage } from "./app-server.ts";
import { Feed, hidden, Report, type Snapshot, WorkerFeed } from "./feed.ts";
import { quotaPlugin } from "./plugin.ts";
import { localCache, route } from "./relay.ts";

// This local hold runs as the server, only after the viewer passes both admission checks.
const Relay = quotaPlugin.local("relay", { version: 4, params: { session: SessionId }, members: { report: Report } });
export default defineFacet((host) => {
	const read = localCache(() => localUsage(pluginFile("package.json")));
	host.serve(Relay, (params, self) => {
		const source = self.get(WorkerFeed, params);
		const state = self.writable<Snapshot>(hidden);
		self.onLive(async (ctx) => {
			const watch = await source.enabled.watch(ctx);
			const relay = route(read, (v) => state.set(v));
			const refresh = () => {
				void relay.change(watch.value);
			};
			watch.start(async () => refresh());
			refresh();
			const timer = setInterval(() => {
				if (watch.value) refresh();
			}, 300000);
			try {
				await untilAborted(ctx);
			} finally {
				clearInterval(timer);
				relay.stop();
				await watch.stop();
			}
		});
		return { report: self.derive([state], ([r]) => r) };
	});
	host.serve(
		Feed,
		(params, _principal, _admitted, self) => {
			const source = self.get(Relay, params);
			return { report: self.derive([source.report], ([r]) => r) };
		},
		{
			admit: (params, principal, self) => {
				const owner = admitOwner(params, principal, self);
				const access = self.get(SessionAccess, { session: params.session, callerKey: callerKey(principal) }).answer;
				return self.derive([owner, access], ([decision, grant]) =>
					grant?.ticks.includes("read") ? decision : deny("No session access"),
				);
			},
		},
	);
});
