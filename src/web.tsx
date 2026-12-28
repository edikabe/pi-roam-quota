import {
	contribute,
	defineFacet,
	type SessionId,
	sessionOf,
	Translations,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { MyPreferences, readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	createPortal,
	MonitoringIcon,
	pageHold,
	useHeld,
	useMe,
	useMessages,
	usePageView,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute, useDrawnPage } from "@earendil-works/pi-roam/v1/web/kit";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useState } from "react";
import { display, ringColor } from "./display.ts";
import { Feed } from "./feed.ts";
import { messages } from "./messages.ts";
import { quotaPlugin as quota } from "./plugin.ts";
import { type Options, preferences, section } from "./preferences.ts";
import { Settings } from "./settings.tsx";

const CURRENT = ["current"] as const;
const READ = ["report"] as const;
function Badge({ session }: { session: SessionId }) {
	const pref = useHeld(MyPreferences, { key: preferences.name }, CURRENT);
	if (pref.kind !== "ready") return null;
	const options = readPreferenceValue(preferences, pref.held.data.current);
	return options.openai || options.codex ? <Meter session={session} options={options} /> : null;
}
function Meter({ session, options }: { session: SessionId; options: Options }) {
	const hold = useHeld(Feed, { session, ...options }, READ);
	const { locale, t } = useMessages(messages);
	const [now, setNow] = useState(Date.now);
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 30000);
		return () => clearInterval(timer);
	}, []);
	if (hold.kind !== "ready" || hold.held.data.report.at === -2) return null;
	const { lines, title } = display(hold.held.data.report, locale, t, now, options.minutes);
	return (
		<button
			type="button"
			data-quota-badge=""
			onClick={() => openModalRoute(MeModalRoute, [section])}
			title={`${title}\n${t("open")}`}
			aria-label={`${t("open")} · ${title}`}
			style={{
				display: "grid",
				background: "transparent",
				color: "inherit",
				fontFamily: "inherit",
				border: 0,
				cursor: "pointer",
				padding: "2px 0",
				fontSize: 11,
				lineHeight: "13px",
				fontVariantNumeric: "tabular-nums",
				textAlign: "right",
				whiteSpace: "nowrap",
			}}
		>
			{lines.map((line) => (
				<span key={line.text} style={{ display: "flex", alignItems: "center", justifyContent: "end", gap: 4 }}>
					{line.remaining !== null && (
						<svg
							aria-hidden="true"
							width="13"
							height="13"
							viewBox="0 0 16 16"
							fill="none"
							strokeWidth="2.5"
							style={{ flexShrink: 0 }}
						>
							<circle cx="8" cy="8" r="6" stroke="currentColor" opacity="0.22" />
							<circle
								cx="8"
								cy="8"
								r="6"
								pathLength="100"
								stroke={ringColor(line.remaining)}
								strokeDasharray={`${line.remaining} 100`}
								transform="rotate(-90 8 8)"
							/>
						</svg>
					)}
					{line.text}
				</span>
			))}
		</button>
	);
}
function Placement({ session }: { session: SessionId }) {
	const [slot, setSlot] = useState<HTMLElement | null>(null);
	useEffect(() => {
		const el = document.createElement("span");
		el.style.cssText = "min-width:0;overflow:hidden";
		const sync = () => {
			const trigger = document.querySelector(
				'[data-coding-rail-foot] > [data-coding-rail-collapse][aria-expanded="true"]',
			);
			if (!trigger) {
				el.remove();
				setSlot(null);
				return;
			}
			if (trigger.nextSibling !== el) trigger.after(el);
			setSlot(el);
		};
		const observer = new MutationObserver(sync);
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["aria-expanded"],
		});
		sync();
		return () => {
			observer.disconnect();
			el.remove();
		};
	}, []);
	return slot ? createPortal(<Badge key={session} session={session} />, slot) : null;
}
const INFO = ["info"] as const;
function Place({ workspace }: { workspace: WorkspaceId }) {
	const place = useWorkspace(workspace, INFO);
	return place.kind === "ready" && place.held.data.info.kind === SessionWorkspace.name ? (
		<Placement session={sessionOf(workspace)} />
	) : null;
}
function Mount() {
	const me = useMe();
	const page = useDrawnPage(usePageView());
	const target = page.kind === "app" || page.kind === "target" ? page.target : undefined;
	return me?.kind === "person" && me.owner && target?.kind === "workspace" ? (
		<Place workspace={target.workspace} />
	) : null;
}
export default defineFacet((host, self) => {
	self.contribute(Translations, messages.translations);
	preferenceSection(self, {
		name: section,
		icon: MonitoringIcon,
		title: messages.message("title"),
		component: Settings,
	});
	contribute(host, quota.id("page"), (live) => {
		pageHold(live, Mount);
	});
});
