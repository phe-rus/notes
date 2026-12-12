// bun tools/live-window/seed.ts [persona-folder ...]   (default: every folder in personas/)
// Loads personas/<Persona>/**/*.md into the ONE live window's scratch notebook as folders and notes.
// How: create each folder/note through the app, give it a plain one-heading body (the mirror only reads
// back plain notes), overwrite its readable file with the real markdown, then sync_from_files imports it.
// Markdown understood: "# Title", "## " headings, "- " bullets, "1. " numbers, "- [ ]" checks, "| a | b |" tables.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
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


const T = (text: string) => ({ type: "text", text, detail: 0, format: 0, mode: "normal", style: "", version: 1 });
const blk = (type: string, extra: object, children: unknown[]) => ({ type, ...extra, children, direction: "ltr", format: "", indent: 0, version: 1 });
function lexical(md: string) {
	const out: any[] = []; const texts: string[] = []; let list: any = null;
	for (const raw of md.split("\n")) {
		const line = raw.trimEnd(); if (!line.trim()) { list = null; continue; }
		if (/^\|[\s|:-]+\|$/.test(line)) continue;
		let m: RegExpMatchArray | null;
		const item = (kind: string, text: string, checked?: boolean) => {
			if (!list || list.listType !== kind) { list = blk("list", { listType: kind, tag: kind === "number" ? "ol" : "ul", start: 1 }, []); out.push(list); }
			list.children.push(blk("listitem", { value: list.children.length + 1, ...(checked === undefined ? {} : { checked }) }, [T(text)])); texts.push(text);
		};
		if ((m = line.match(/^- \[( |x)\] (.*)$/))) item("check", m[2], m[1] === "x");
		else if ((m = line.match(/^- (.*)$/))) item("bullet", m[1]);
		else if ((m = line.match(/^\d+\. (.*)$/))) item("number", m[1]);
		else { list = null;
			if ((m = line.match(/^(#{1,2}) (.*)$/))) { out.push(blk("heading", { tag: "h" + m[1].length }, [T(m[2])])); texts.push(m[2]); }
			else if (line.startsWith("|")) { const t = line.split("|").map((c) => c.trim()).filter(Boolean).join(" — "); out.push(blk("paragraph", {}, [T(t)])); texts.push(t); }
			else { out.push(blk("paragraph", {}, [T(line)])); texts.push(line); } }
	}
	return { body: JSON.stringify({ root: blk("root", {}, out) }), text: texts.join("\n") };
}

const names = process.argv.slice(2);
const personas = names.length ? names : readdirSync(join(here, "personas")).filter((n) => statSync(join(here, "personas", n)).isDirectory());
const pending: { rel: string; content: string }[] = [];

async function walk(dir: string, rel: string, parentId: string | null): Promise<string[]> {
	const made: string[] = [];
	for (const entry of readdirSync(dir).sort()) {
		const full = join(dir, entry);
		if (statSync(full).isDirectory()) {
			// A folder beside a note of the same name holds that note's sub-notes, not a folder of its own.
			if (existsSync(join(dir, entry + ".md"))) continue;
			const f = await run(`return await invoke("create_artifact",{name:${JSON.stringify(entry)},kind:"folder",parentId:${JSON.stringify(parentId)}})`);
			await walk(full, `${rel}/${entry.replace(/[\\/:*?"<>|]/g, "-")}`, f.id);
			made.push(f.id);
		} else if (entry.endsWith(".md")) {
			const content = readFileSync(full, "utf8");
			const title = content.split("\n")[0].replace(/^# /, "").trim();
			const n = await run(`return await invoke("create_artifact",{name:${JSON.stringify(title)},kind:"file",parentId:${JSON.stringify(parentId)}})`);
			const L = lexical(content);
			const kids = join(dir, entry.slice(0, -3));
			await run(`return await invoke("update_artifact_body",{id:${JSON.stringify(n.id)},body:${JSON.stringify(L.body)},text:${JSON.stringify(L.text)}})`);
			made.push(n.id);
			if (existsSync(kids) && statSync(kids).isDirectory()) {
				// A sub-note is a note; its block sits in the parent's body.
				const subs = await walk(kids, "", n.id);
				const doc = JSON.parse(L.body);
				for (const id of subs) doc.root.children.push({ type: "note-reference", version: 1, targetId: id, mode: "page" });
				await run(`return await invoke("update_artifact_body",{id:${JSON.stringify(n.id)},body:${JSON.stringify(JSON.stringify(doc))},text:${JSON.stringify(L.text)}})`);
			}
		}
	}
	return made;
}
for (const p of personas) {
	const f = await run(`return await invoke("create_artifact",{name:${JSON.stringify(p)},kind:"folder",parentId:null})`);
	await walk(join(here, "personas", p), p, f.id);
}
console.log(`seeded`);
