/**
 * Writes notes/src/features/settings/licenses.json: every third-party package that ships in the
 * app (web packages and Rust crates), with its version, licence and licence text. Run with `bun tools/licenses.ts` after dependencies change.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";

const root = join(import.meta.dir, "..");
const out = join(root, "notes/src/features/settings/licenses.json");

type Entry = { name: string; version: string; license: string; kind: "web" | "native"; text: string };
const entries = new Map<string, Entry>();
const MAX_TEXT = 12_000;

function licenceText(dir: string) {
	if (!existsSync(dir)) return "";
	const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying|notice)(\.|$|-)/i.test(f) && !/\.(js|ts|json)$/.test(f));
	if (!file) return "";
	try {
		return readFileSync(join(dir, file), "utf8").trim().slice(0, MAX_TEXT);
	} catch {
		return "";
	}
}

// Web packages: the runtime dependencies of the app and the editor, and theirs, found through node_modules.
function find(name: string, from: string) {
	let dir = from;
	for (;;) {
		const p = join(dir, "node_modules", name);
		if (existsSync(join(p, "package.json"))) return p;
		const up = dirname(dir);
		if (up === dir) return null;
		dir = up;
	}
}
function walk(name: string, from: string) {
	const dir = find(name, from);
	if (!dir) return;
	const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
	const key = `web:${pkg.name}@${pkg.version}`;
	if (entries.has(key)) return;
	const license = typeof pkg.license === "string" ? pkg.license : (pkg.license?.type ?? pkg.licenses?.map((l: { type: string }) => l.type).join(" OR ") ?? "Unknown");
	entries.set(key, { name: pkg.name, version: pkg.version, license, kind: "web", text: licenceText(dir) });
	for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies })) walk(dep, dir);
}
for (const app of ["notes", "packages/kernel"]) {
	const pkg = JSON.parse(readFileSync(join(root, app, "package.json"), "utf8"));
	for (const dep of Object.keys(pkg.dependencies ?? {})) {
		if (dep.startsWith("@notables/")) continue;
		walk(dep, join(root, app));
	}
}

// Rust crates the app is built from (not build tools or tests).
const meta = JSON.parse(
	spawnSync("cargo", ["metadata", "--format-version", "1", "--manifest-path", join(root, "notes/src-tauri/Cargo.toml")], { maxBuffer: 1 << 30 }).stdout.toString(),
);
const byId = new Map<string, any>(meta.packages.map((p: any) => [p.id, p]));
const nodes = new Map<string, any>(meta.resolve.nodes.map((n: any) => [n.id, n]));
const seen = new Set<string>();
const visit = (id: string) => {
	if (seen.has(id)) return;
	seen.add(id);
	for (const dep of nodes.get(id)?.deps ?? [])
		if (dep.dep_kinds.some((k: any) => k.kind === null)) visit(dep.pkg);
};
visit(meta.resolve.root);
for (const id of seen) {
	const p = byId.get(id);
	if (!p || id === meta.resolve.root || !p.source) continue;
	entries.set(`native:${p.name}@${p.version}`, {
		name: p.name,
		version: p.version,
		license: p.license ?? "See package",
		kind: "native",
		text: licenceText(dirname(p.manifest_path)),
	});
}

const list = [...entries.values()].sort((a, b) => a.name.localeCompare(b.name));
// Many packages carry word-for-word the same text, so each distinct text is kept once.
const texts: string[] = [];
const packages = list.map(({ text, ...rest }) => {
	if (!text) return { ...rest, text: -1 };
	let at = texts.indexOf(text);
	if (at < 0) at = texts.push(text) - 1;
	return { ...rest, text: at };
});
writeFileSync(out, JSON.stringify({ texts, packages }));
console.log(`${list.length} packages (${list.filter((e) => e.kind === "web").length} web, ${list.filter((e) => e.kind === "native").length} native) -> ${out}`);
