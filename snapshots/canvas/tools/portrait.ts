import { readFileSync, writeFileSync } from "node:fs";

const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
const src = readFileSync(`${dir}/Tablet.dc.html`, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};

// ---- split the landscape board into pieces
const n0 = src.indexOf('<nav aria-label="Library"');
const n1 = src.indexOf("</nav>") + "</nav>".length;
must(n0 > 0 && n1 > n0, "nav not found");
let nav = src.slice(n0, n1);

const toggleM = nav.match(/<button aria-label="Hide library"[^\n]*\n/);
must(!!toggleM, "toggle not found");
const toggle = toggleM![0]
	.replace("Hide library", "Show library")
	.replace("width: 32px; height: 32px;", "width: 36px; height: 36px; flex-shrink: 0;");

// editor = the page with the sidebar taken out
const cmt = src.indexOf("<!-- Library -->");
let editor = src.slice(0, cmt >= 0 && cmt < n0 ? cmt : n0) + src.slice(n1);

editor = editor.replace("width: 1194px; height: 834px;", "width: 834px; height: 1194px;");
editor = editor.replace("margin: 12px 12px 12px 0;", "margin: 12px;");
editor = editor.replace("<title>iPad landscape · note editor</title>", "<title>iPad portrait · note editor</title>");

const lead = '<div style="display: flex; align-items: center; gap: 8px">\n<h1';
must(editor.includes(lead), "header lead not found");
editor = editor.replace(lead, '<div style="display: flex; align-items: center; gap: 8px">\n' + toggle + "<h1");

writeFileSync(`${dir}/Portrait.dc.html`, editor);

// ---- library open: the same page, dimmed, with the library floating over it
const overlayNav = nav
	.replace(
		"width: 320px; flex-shrink: 0; min-height: 0; box-sizing: border-box; padding: 0 12px 12px; display: flex; flex-direction: column; overflow: hidden",
		"position: absolute; left: 12px; top: 12px; bottom: 12px; z-index: 10; width: 340px; box-sizing: border-box; padding: 0 12px 12px; display: flex; flex-direction: column; overflow: hidden; border-radius: 22px; corner-shape: squircle; background: #F3EFE6; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.12), 0 16px 48px rgba(40, 30, 0, 0.22)",
	)
	.replace("Show library", "Hide library")
	.replace('aria-label="Show library"', 'aria-label="Hide library"');
must(overlayNav.includes("z-index: 10"), "overlay nav not applied");

const scrim = '<div aria-hidden="true" style="position: absolute; inset: 0; z-index: 9; background: rgba(28, 28, 30, 0.16)"></div>\n';
const end = editor.lastIndexOf("</div>\n</x-dc>");
must(end > 0, "root close not found");
const open = editor.slice(0, end) + scrim + overlayNav + "\n" + editor.slice(end);
writeFileSync(`${dir}/PortraitLibrary.dc.html`, open.replace("<title>iPad portrait · note editor</title>", "<title>iPad portrait · library open</title>"));

// ---- register both boards
const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
cfg.boards["Portrait.dc.html"] = { x: 1300, y: 2200, w: 834, h: 1194, title: "Medium · iPad portrait · Note editor" };
cfg.boards["PortraitLibrary.dc.html"] = { x: 2200, y: 2200, w: 834, h: 1194, title: "Medium · iPad portrait · Library open" };
for (const n of ["Portrait.dc.html", "PortraitLibrary.dc.html"]) if (!cfg.order.includes(n)) cfg.order.push(n);
// one horizontal row, top-aligned, 100px apart, in reading order
const row = ["Main.dc.html", "Gallery.dc.html", "List.dc.html", "Web.dc.html", "Tablet.dc.html", "Portrait.dc.html", "PortraitLibrary.dc.html"];
let x = 0;
for (const n of row) {
	cfg.boards[n].x = x;
	cfg.boards[n].y = 0;
	x += cfg.boards[n].w + 100;
}
cfg.order = row;
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("ok", editor.length, open.length);
