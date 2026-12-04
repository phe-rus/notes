import { readFileSync, writeFileSync } from "node:fs";

const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
let s = readFileSync(`${dir}/Main.dc.html`, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};
const swap = (a: string, b: string) => {
	must(s.includes(a), "missing: " + a.slice(0, 70));
	s = s.replace(a, b);
};

swap("<title>Desktop app · note editor</title>", "<title>iPad landscape · note editor</title>");

// --- the screen: 11" iPad landscape, status bar on top, rounded display
swap("width: 1440px; height: 900px;", "width: 1194px; height: 834px; padding-top: 24px;");
swap("border-radius: 26px;", "border-radius: 18px;");
swap("box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.18), 0 24px 64px rgba(40, 30, 0, 0.18);", "box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.18);");

const rootEnd = s.indexOf(">", s.indexOf('<div style="width: 1194px;')) + 1;
const status = `
<!-- iPadOS status bar -->
<div aria-hidden="true" style="position: absolute; top: 0; left: 0; right: 0; height: 24px; z-index: 5; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; font-size: 13px; font-weight: 600; color: #1C1C1E">
<span>9:41 <span style="margin-left: 6px; font-weight: 500">Tue Dec 3</span></span>
<span style="display: flex; align-items: center; gap: 8px; font-weight: 500">
<svg width="17" height="12" viewBox="0 0 17 12" fill="#1C1C1E"><path d="M8.5 2.2c2.2 0 4.2.9 5.7 2.3l1.2-1.3A10.4 10.4 0 0 0 8.5.4C5.7.4 3.1 1.5 1.1 3.2l1.2 1.3A8.6 8.6 0 0 1 8.5 2.2zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3a6.6 6.6 0 0 0-9.2 0l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zm0 3.4c-.6 0-1.1.2-1.5.6L8.5 11.4 10 9.8c-.4-.4-.9-.6-1.5-.6z"/></svg>
<span>100%</span>
<svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x="0.5" y="0.5" width="22" height="11" rx="3.5" stroke="#1C1C1E" opacity="0.4"/><rect x="2" y="2" width="19" height="8" rx="2.2" fill="#1C1C1E"/><path d="M24 4v4c.8-.3 1.4-1.1 1.4-2S24.800 4.300 24 4z" fill="#1C1C1E" opacity="0.45"/></svg>
</span>
</div>
`;
s = s.slice(0, rootEnd) + status + s.slice(rootEnd);

// --- no window controls on iPadOS
const g0 = s.indexOf('<div role="group" aria-label="Window controls"');
const g1 = s.indexOf('<button aria-label="Hide library"');
must(g0 > 0 && g1 > g0, "window controls not found");
s = s.slice(0, g0) + s.slice(g1);

// --- sidebar: touch-size rows, scrolling middle, pinned profile
const n0 = s.indexOf('<nav aria-label="Library"');
const n1 = s.indexOf("</nav>") + "</nav>".length;
let nav = s.slice(n0, n1);
nav = nav.split("height: 28px;").join("height: 36px;");
const act = "height: 32px; display: flex; align-items: center; gap: 10px; padding: 0 8px; border-radius: 8px; color: #6B6458";
must(nav.includes(act), "action row not found");
nav = nav.replace(act, "height: 40px; display: flex; align-items: center; gap: 10px; padding: 0 8px; border-radius: 8px; color: #6B6458");
const wrapOpen = '<div style="display: flex; flex-direction: column; gap: 2px">\n<sc-for list="{{actions}}"';
must(nav.includes(wrapOpen), "actions block not found");
nav = nav.replace(wrapOpen, '<div style="flex: 1; min-height: 0; overflow-y: auto; margin: 0 -12px; padding: 0 12px">\n' + wrapOpen);
must(nav.includes('<div style="flex: 1"></div>'), "spacer not found");
nav = nav.replace('<div style="flex: 1"></div>', "</div>");
s = s.slice(0, n0) + nav + s.slice(n1);

// --- plain state: no open menu, no open Aa panel, no hover, Aa not pressed, Versions card closed
const m0 = s.indexOf("<!-- Row menu");
const end = s.indexOf("</div>\n</x-dc>");
must(m0 > 0 && end > m0, "row menu not found");
s = s.slice(0, m0) + s.slice(end);

const p0 = s.indexOf("<!-- Format panel");
const p1 = s.indexOf("<!-- Floating writing tools -->");
must(p0 > 0 && p1 > p0, "format panel not found");
s = s.slice(0, p0) + s.slice(p1);

swap(
	'<button aria-label="Format" aria-pressed="true" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: #FBEFF0; color: #9E3B4F;',
	'<button aria-label="Format" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: transparent; color: inherit;',
);
swap("{ open: true, folder: true, hover: true }", "{ open: true, folder: true }");

const a0 = s.indexOf("<!-- Floating details card");
const a1 = s.indexOf("</aside>") + "</aside>".length;
must(a0 > 0 && a1 > a0, "details card not found");
s = s.slice(0, a0) + s.slice(a1);

// --- header: 56 tall, 40px touch buttons, versions trigger no longer pressed
const h0 = s.indexOf("<header");
const h1 = s.indexOf("</header>");
let hd = s.slice(h0, h1);
hd = hd.replace("height: 52px;", "height: 56px;");
hd = hd.split("width: 32px; height: 32px;").join("width: 40px; height: 40px;");
hd = hd.replace(' aria-pressed="true"', "").replace("border-radius: 16px; background: #EFEBE2; color: #1C1C1E;", "border-radius: 20px; background: transparent; color: inherit;");
hd = hd.split("border-radius: 16px; background: #F3EFE6; color: #6B6458;").join("border-radius: 20px; background: #F3EFE6; color: #6B6458;");
s = s.slice(0, h0) + hd + s.slice(h1);

// --- home indicator
const rootClose = s.lastIndexOf("</div>\n</x-dc>");
s = s.slice(0, rootClose) + '<div aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 6px; margin: 0 auto; width: 140px; height: 5px; border-radius: 3px; background: #1C1C1E; opacity: 0.3"></div>\n' + s.slice(rootClose);

writeFileSync(`${dir}/Tablet.dc.html`, s);

const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
cfg.boards["Tablet.dc.html"] = { x: 0, y: 2200, w: 1194, h: 834, title: "Medium · iPad landscape · Note editor" };
if (!cfg.order.includes("Tablet.dc.html")) cfg.order.push("Tablet.dc.html");
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("ok", s.length);
