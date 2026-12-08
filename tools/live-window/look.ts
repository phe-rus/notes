// bun tools/live-window/look.ts <shot-name> [js to run first]
// Drives the ONE live window (session from start.sh): optionally runs JS, then saves <LIVE>/<shot-name>.png. Never opens or closes a window.
import { readFileSync } from "node:fs";

const LIVE = process.env.LIVE ?? "/tmp/notables-live";
const id = readFileSync(`${LIVE}/session.id`, "utf8").trim();
const base = `http://127.0.0.1:4444/session/${id}`;
const call = async (method: string, path: string, body?: unknown) =>
	(await fetch(base + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined })).json() as Promise<{ value: unknown }>;

const [name, js] = process.argv.slice(2);
if (js) {
	const out = (await call("POST", "/execute/sync", { script: js, args: [] })).value;
	if (out !== null && out !== undefined) console.log(out);
	await Bun.sleep(Number(process.env.WAIT ?? 1800));
}
await Bun.write(`${LIVE}/${name}.png`, Buffer.from((await call("GET", "/screenshot")).value as string, "base64"));
