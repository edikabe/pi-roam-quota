import { allow, constant, defineFacet, deny, untilAborted } from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { type InterfaceHeld, SessionSettings, thingHarness } from "@earendil-works/pi-roam/v1/worker/harness";

import { WorkerFeed } from "./feed.ts";
import { active, supported } from "./selection.ts";

type Held = InterfaceHeld<typeof ModelProvider>;

export default defineFacet((host, facet) => {
	let held: readonly Held[] = [];
	const listeners = new Set<() => void>();
	thingHarness(facet, ModelProvider, (things) => {
		held = things;
		for (const listener of listeners) listener();
		return {};
	});
	host.serve(
		WorkerFeed,
		(params, _principal, _admitted, self) => {
			const settings = self.registry(SessionSettings);
			const state = self.writable(false);
			self.onLive(async (ctx) => {
				const watch = await settings.watch(ctx);
				const run = () => {
					const choice = active(settings.value);
					const provider = held.find((h) => h.thing === choice?.provider);
					state.set(
						provider !== undefined &&
							supported(provider.kind, provider.ref.info.value, provider.granted.has("use"), params),
					);
				};
				listeners.add(run);
				watch.start(async () => run());
				run();
				try {
					await untilAborted(ctx);
				} finally {
					listeners.delete(run);
					await watch.stop();
				}
			});
			return { enabled: self.derive([state], ([r]) => r) };
		},
		{ admit: (_params, principal) => constant(principal.kind === "server" ? allow({}) : deny("Server only")) },
	);
});
