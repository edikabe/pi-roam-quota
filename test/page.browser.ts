import { appendFile, cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as ctx } from "@earendil-works/pi-roam/v1";
import { MyPreferences } from "@earendil-works/pi-roam/v1/preferences";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	BROWSER_SKIP,
	DESKTOP,
	ids,
	openPage,
	owner,
	TEST_MODEL_PROVIDER,
	testModelProvider,
} from "@earendil-works/pi-roam/v1/testing";

for (const providerType of ["openai", "openai-codex"])
	test(`${providerType}: settings, persistence, language and session changes`, { skip: BROWSER_SKIP }, async (t) => {
		const dir = await mkdtemp(join(tmpdir(), "quota-"));
		t.after(() => rm(dir, { recursive: true, force: true }));
		await cp(join(import.meta.dirname, ".."), dir, {
			recursive: true,
			filter: (path) => !["node_modules", ".git", "test"].includes(basename(path)),
		});
		await writeFile(
			join(dir, "src/app-server.ts"),
			`export async function localUsage(manifest:string){if(!manifest.endsWith('package.json'))throw Error();return {at:Date.now(),rows:[{minutes:10080,used:16,reset:0}]}}`,
		);
		await appendFile(
			join(dir, "src/selection.ts"),
			`\nconst original=supported;supported = (kind,_info,use,enabled)=>kind==='pi.test-model-provider.faux' && original('pi.providers.${providerType}',{providerType:'${providerType}',method:'oauth'},use,enabled);\n`,
		);
		const page = await openPage({ plugins: [TEST_MODEL_PROVIDER, dir], as: owner, viewport: DESKTOP }, ctx);
		t.after(() => page.close(ctx));
		const client = await page.server.client(page.as, ctx);
		const language = (value: string) =>
			client.root(
				async (root) =>
					(await root.get(MyPreferences, { key: "pi.chrome.language" })).set({ version: 1, value }, root),
				ctx,
			);
		await language("en");
		const pi = await page.server.host.root(async (root) => (await root.get(Things, {})).pi({}, root), ctx);
		const provider = await testModelProvider(page.server, { workspace: pi, by: page.as, script: ["test"] }, ctx);
		const model = { provider, model: ids.model("faux-1"), thinking: "off" } as const;
		const make = (choice: typeof model | null) =>
			page.server.host.root(
				async (root) =>
					(
						await makeWorkspace(
							await root.get(Things, {}),
							SessionWorkspace,
							{
								workspace: pi,
								name: choice ? "Quota test" : "Other session",
								input: { model: choice },
								by: { kind: "person", person: page.as.person },
							},
							root,
						)
					).workspace,
				ctx,
			);
		const session = await make(model);
		const other = await make(null);
		await page.open(`/at/w/${session}?app=pi.coding.app`);
		const b = page.browser;
		const badge = `document.querySelector('[data-coding-rail-foot] [data-quota-badge]')`;
		try {
			await b.wait(
				`${badge}?.innerText.includes('84% · 7d') && ${badge}.querySelector('circle[pathLength]')?.getAttribute('stroke-dasharray')==='84 100'`,
			);
			await b.wait(`${badge}?.title.includes('Local Codex account')===true`);
			await b.click("[data-quota-badge]");
			const select = "document.querySelector('[data-quota-interval]')";
			await b.wait(`${select}?.value==='5'&&document.body.innerText.includes('Automatic refresh')`);
			await b.evaluate(
				`(()=>{const s=${select};s.value='1';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`,
			);
			await b.wait(`${select}?.value==='1'&&!${select}.disabled`);
			await language("fr");
			await b.wait(`document.body.innerText.includes('Actualisation automatique')`);
			const key = providerType === "openai" ? "openai" : "codex";
			const toggle = `[data-quota-provider=${key}]`;
			await b.click(toggle);
			await b.wait(`!${badge}&&!${select}.disabled`);
			await page.open(`/at/w/${session}?app=pi.coding.app&modal=pi.chrome.me/codex-quota`);
			await b.wait(`${select}?.value==='1'&&!${badge}`);
			await b.click(toggle);
			await b.wait(`${badge}?.innerText.endsWith('% · 7j')`);
			await page.open(`/at/w/${session}?app=pi.coding.app`);
			await b.wait(`${badge}?.innerText.endsWith('% · 7j')`);
			await b.click("[data-coding-rail-collapse]");
			await b.wait(`!${badge}`);
			await b.click("[data-coding-rail-collapse]");
			await b.wait(`${badge}?.title.includes('Quota Codex restant')`);
			await b.wait(`${badge}?.title.includes('Compte Codex local')===true`);
			await b.click(`[data-coding-row="${other}"]`);
			await b.wait(`location.pathname.includes('${other}') && !${badge}`);
			await b.click(`[data-coding-row="${session}"]`);
			await b.wait(`${badge}?.innerText.endsWith('% · 7j')`);
		} catch (e) {
			console.error(
				await b.evaluate(
					`document.querySelector('[data-coding-rail-foot]')?.outerHTML.slice(0,1700)??document.body.innerText.slice(0,300)`,
				),
			);
			throw e;
		}
	});
