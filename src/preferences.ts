import { bool, int, obj, type Static } from "@earendil-works/pi-roam/v1";
import { quotaPlugin } from "./plugin.ts";
export const providers = { openai: bool(), codex: bool() };
export const maxMinutes = 30;
export const fields = { ...providers, minutes: int({ min: 1, max: maxMinutes }) };
const schema = obj(fields);
export type Options = Static<typeof schema>;
export const defaults: Options = { openai: true, codex: true, minutes: 5 };
export const preferences = quotaPlugin.preference<Options>("display", { version: 1, schema, default: defaults });
export const section = "codex-quota";
export function interval(minutes: number) {
	return minutes * 60000;
}
