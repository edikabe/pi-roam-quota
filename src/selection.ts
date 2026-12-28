import type { SessionSettings } from "@earendil-works/pi-roam/v1/worker/harness";
import { defaults, type Options } from "./preferences.ts";
export function active(settings: SessionSettings | null | undefined) {
	if (!settings?.known || settings.ended) return null;
	return settings.conversations.get(settings.main)?.model ?? settings.model;
}
export function supported(
	kind: string,
	info: { providerType: string; method: string },
	use: boolean,
	enabled: Pick<Options, "openai" | "codex"> = defaults,
) {
	if (!use || info.method !== "oauth") return false;
	if (kind !== `pi.providers.${info.providerType}`) return false;
	return info.providerType === "openai" ? enabled.openai : info.providerType === "openai-codex" && enabled.codex;
}
