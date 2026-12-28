import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { exchange } from "./limits.ts";
// Resolve the pinned CLI's platform package, never a global command on PATH.
export function executable(manifest: string, platform: string = process.platform, arch: string = process.arch) {
	const os =
		platform === "darwin"
			? "apple-darwin"
			: platform === "linux"
				? "unknown-linux-musl"
				: platform === "win32"
					? "pc-windows-msvc"
					: null;
	const cpu = arch === "arm64" ? "aarch64" : arch === "x64" ? "x86_64" : null;
	if (!os || !cpu) throw Error();
	const cli = createRequire(manifest).resolve("@openai/codex/package.json");
	const pkg = createRequire(cli).resolve(`@openai/codex-${platform}-${arch}/package.json`);
	return join(dirname(pkg), "vendor", `${cpu}-${os}`, "bin", platform === "win32" ? "codex.exe" : "codex");
}
export async function localUsage(manifest: string) {
	const bin = executable(manifest);
	const dir = await mkdtemp(join(tmpdir(), "quota-rpc-"));
	try {
		const env: NodeJS.ProcessEnv = {};
		for (const key of [
			"HOME",
			"USER",
			"PATH",
			"CODEX_HOME",
			"USERPROFILE",
			"SystemRoot",
			"LOCALAPPDATA",
			"APPDATA",
			"TMPDIR",
			"TMP",
			"TEMP",
			"LANG",
			"XDG_CONFIG_HOME",
			"XDG_RUNTIME_DIR",
			"DBUS_SESSION_BUS_ADDRESS",
		])
			if (process.env[key]) env[key] = process.env[key];
		const child = spawn(bin, ["app-server", "--listen", "stdio://", "--log-dir", dir], {
			cwd: dir,
			env,
			stdio: ["pipe", "pipe", "ignore"],
			windowsHide: true,
			timeout: 15000,
			killSignal: "SIGKILL",
		});
		const closed = new Promise<void>((resolve) => child.once("close", () => resolve()));
		const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
		const stop = () => {
			lines.close();
			child.kill();
		};
		child.once("error", stop);
		child.stdin.on("error", stop);
		lines.on("error", stop);
		try {
			return await exchange(lines[Symbol.asyncIterator](), (message) => {
				child.stdin.write(message);
			});
		} finally {
			lines.close();
			child.stdin.end();
			const timer = setTimeout(() => child.kill("SIGKILL"), 750);
			await closed;
			clearTimeout(timer);
		}
	} finally {
		await rm(dir, { recursive: true, force: true, maxRetries: 2 }).catch(() => {});
	}
}
