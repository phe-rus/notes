// Freeze one approved screen into snapshots/<category>/<screen>.png
// Usage: bun snapshots/snapshot.ts <category>/<screen> <width> <height>
//   e.g. bun snapshots/snapshot.ts desktop/note-editor 1440 900
// Renders the screen from the project's own Vite server at 2x with headless Chromium.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium, ensureVite, repo, viewer } from "./lib";

const [target, w, h] = Bun.argv.slice(2);
if (!target || !w || !h) {
	console.error("usage: bun snapshots/snapshot.ts <category>/<screen> <width> <height>");
	process.exit(1);
}

const out = join(repo, "snapshots", `${target}.png`);
mkdirSync(dirname(out), { recursive: true });

const stop = await ensureVite();
const proc = Bun.spawn(
	[
		chromium(),
		"--no-sandbox",
		"--hide-scrollbars",
		"--force-device-scale-factor=2",
		`--window-size=${w},${h}`,
		"--virtual-time-budget=8000",
		`--screenshot=${out}`,
		viewer(target),
	],
	{ stdout: "ignore", stderr: "ignore" },
);
const code = await proc.exited;
stop();
console.log(code === 0 ? `wrote ${out}` : `chromium exited with ${code}`);
process.exit(code);
