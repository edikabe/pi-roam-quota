import { Stack } from "@earendil-works/elanor-react";
import { ErrorLine, RowHeading, RowList, SwitchRow, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { messages } from "./messages.ts";
import { maxMinutes, type Options, preferences } from "./preferences.ts";

const choices = Array.from({ length: maxMinutes }, (_, i) => i + 1);
export function Settings() {
	const { t, locale } = useMessages(messages);
	const [value, set] = usePreference(preferences);
	const action = useAction();
	const save = (change: Partial<Options>) => action.run((ctx) => set({ ...value, ...change }, ctx));
	const minutes = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "long" });
	return (
		<Stack gap="small">
			<RowHeading>{t("providers")}</RowHeading>
			<RowList>
				{(["openai", "codex"] as const).map((key) => (
					<SwitchRow
						key={key}
						label={key === "openai" ? "OpenAI" : "OpenAI Codex"}
						data={{ "data-quota-provider": key }}
						checked={value[key]}
						disabled={action.pending}
						onChange={(checked) => save({ [key]: checked })}
					/>
				))}
			</RowList>
			<small>{t("scope")}</small>
			<RowHeading>{t("refresh")}</RowHeading>
			<label
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					gap: 12,
					flexWrap: "wrap",
				}}
			>
				{t("frequency")}
				<select
					data-quota-interval=""
					disabled={action.pending}
					value={value.minutes}
					onChange={(e) => save({ minutes: Number(e.currentTarget.value) })}
				>
					{choices.map((n) => (
						<option key={n} value={n}>
							{minutes.format(n)}
						</option>
					))}
				</select>
			</label>
			<small>{t("cli")}</small>
			<ErrorLine text={action.error} />
		</Stack>
	);
}
