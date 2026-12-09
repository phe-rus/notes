// bun tools/live-window/seed.ts [persona-folder ...]   (default: every folder in personas/)
// Loads personas/<Persona>/**/*.md into the ONE live window's scratch notebook as folders and notes.
// How: create each folder/note through the app, give it a plain one-heading body (the mirror only reads
// back plain notes), overwrite its readable file with the real markdown, then sync_from_files imports it.
// Markdown understood: "# Title", "## " headings, "- " bullets, "1. " numbers, "- [ ]" checks, "| a | b |" tables.
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LIVE = process.env.LIVE ?? "/tmp/notables-live";
const here = import.meta.dir;
const sid = readFileSync(`${LIVE}/session.id`, "utf8").trim();
const run = async (body: string) => {
	const script = `const done=arguments[arguments.length-1];const invoke=(c,a)=>window.__TAURI_INTERNALS__.invoke(c,a);(async()=>{try{const r=await (async()=>{${body}})();done(JSON.stringify(r??null))}catch(e){done('ERR '+(e&&e.message||e))}})()`;
	const r = await fetch(`http://127.0.0.1:4444/session/${sid}/execute/async`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ script, args: [] }) });
	const v = (await r.json() as { value: string }).value;
	if (v.startsWith("ERR")) throw new Error(v);
	return JSON.parse(v);
};
const plain = (title: string) => JSON.stringify({ root: { type: "root", children: [{ type: "heading", tag: "h1", children: [{ type: "text", text: title, detail: 0, format: 0, mode: "normal", style: "", version: 1 }], direction: "ltr", format: "", indent: 0, version: 1 }], direction: "ltr", format: "", indent: 0, version: 1 } });

const names = process.argv.slice(2);
const personas = names.length ? names : readdirSync(join(here, "personas")).filter((n) => statSync(join(here, "personas", n)).isDirectory());
const pending: { rel: string; content: string }[] = [];

async function walk(dir: string, rel: string, parentId: string | null) {
	for (const entry of readdirSync(dir).sort()) {
		const full = join(dir, entry);
		if (statSync(full).isDirectory()) {
			const f = await run(`return await invoke("create_artifact",{name:${JSON.stringify(entry)},kind:"folder",parentId:${JSON.stringify(parentId)}})`);
			await walk(full, `${rel}/${entry.replace(/[\\/:*?"<>|]/g, "-")}`, f.id);
		} else if (entry.endsWith(".md")) {
			const content = readFileSync(full, "utf8");
			const title = content.split("\n")[0].replace(/^# /, "").trim();
			const n = await run(`return await invoke("create_artifact",{name:${JSON.stringify(title)},kind:"file",parentId:${JSON.stringify(parentId)}})`);
			await run(`return await invoke("update_artifact_body",{id:${JSON.stringify(n.id)},body:${JSON.stringify(plain(title))},text:${JSON.stringify(title)}})`);
			pending.push({ rel: `${rel}/${title.replace(/[\\/:*?"<>|]/g, "-")}.md`, content });
		}
	}
}
for (const p of personas) {
	const f = await run(`return await invoke("create_artifact",{name:${JSON.stringify(p)},kind:"folder",parentId:null})`);
	await walk(join(here, "personas", p), p, f.id);
}
await run(`return await invoke("sync_from_files")`); // writes the mirror files first
await Bun.sleep(500);
for (const { rel, content } of pending) writeFileSync(join(LIVE, "notebook", rel), content);
const changed = await run(`return await invoke("sync_from_files")`);
// Anything that did not import was parked beside the note as "(your edit)"; remove those leftovers.
const sweep = (d: string) => { for (const e of readdirSync(d)) { if (e === ".notes") continue; const f = join(d, e); if (statSync(f).isDirectory()) sweep(f); else if (/\(your edit( \d+)?\)\.md$/.test(e)) rmSync(f); } };
sweep(join(LIVE, "notebook"));
console.log(`seeded ${pending.length} notes, ${changed} imported`);
