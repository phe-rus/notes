// Shared helpers for snapshot.ts (PNG) and board.ts (canvas board).
import { readdirSync } from "node:fs";
import { join } from "node:path";

export const repo = join(import.meta.dir, "..");
export const base = "http://localhost:1420";

const up = () =>
	fetch(base)
		.then((r) => r.ok)
		.catch(() => false);

/** Reuses a running dev server, otherwise starts one. Returns a function that stops what it started. */
export async function ensureVite(): Promise<() => void> {
	if (await up()) return () => {};
	const dev = Bun.spawn(["bunx", "--bun", "vite"], { cwd: repo, stdout: "ignore", stderr: "ignore" });
	for (let i = 0; i < 60 && !(await up()); i++) await Bun.sleep(500);
	if (!(await up())) {
		dev.kill();
		throw new Error("vite did not start on :1420");
	}
	return () => dev.kill();
}

/** The headless Chromium that Playwright already cached on this machine. */
export function chromium(): string {
	const cache = join(process.env.HOME ?? "", ".cache", "ms-playwright");
	const shell = readdirSync(cache).find((d) => d.startsWith("chromium_headless_shell"));
	if (!shell) throw new Error(`no chromium_headless_shell in ${cache}`);
	const dir = join(cache, shell);
	const platform = readdirSync(dir).find((d) => d.startsWith("chrome-headless-shell"));
	return join(dir, platform ?? "", "chrome-headless-shell");
}

export const viewer = (screen: string, extra = "") =>
	`${base}/snapshots/index.html?screen=${screen}${extra}`;
