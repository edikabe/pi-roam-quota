import type { SessionSettings } from "@earendil-works/pi-roam/v1/worker/harness";
export function active(settings: SessionSettings | null | undefined) {
	if (!settings?.known || settings.ended) return null;
	return settings.conversations.get(settings.main)?.model ?? settings.model;
}
export function supported(kind: string, info: { providerType: string; method: string }, use: boolean) {
	if (!use || info.method !== "oauth") return false;
	return (
		(info.providerType === "openai" || info.providerType === "openai-codex") &&
		kind === `pi.providers.${info.providerType}`
	);
}
