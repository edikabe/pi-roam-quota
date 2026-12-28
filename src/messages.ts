import { quotaPlugin as quota } from "./plugin.ts";
export const labels = {
	en: {
		cli: "Local Codex account · may differ from this session",
		error: "Local Codex quota unavailable. Check your Codex ChatGPT sign-in.",
		remaining: "Remaining Codex quota",
		short: "5h",
		week: "7d",
		reset: "Resets",
		updated: "Updated",
		loading: "Loading Codex usage…",
	},
	fr: {
		cli: "Compte Codex local · peut différer de celui de la session",
		error: "Quota local indisponible. Vérifie ta connexion ChatGPT dans Codex.",
		remaining: "Quota Codex restant",
		short: "5h",
		week: "7j",
		reset: "Réinitialisation",
		updated: "Mis à jour",
		loading: "Chargement des quotas Codex…",
	},
};
export const messages = quota.messages(labels);
