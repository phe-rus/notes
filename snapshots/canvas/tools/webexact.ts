import { readFileSync, writeFileSync } from "node:fs";

const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
let s = readFileSync(`${dir}/Main.dc.html`, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};

s = s.replace("<title>Desktop app · note editor</title>", "<title>Web desktop · note editor</title>");

// the only difference: no minimize / maximize / close
const g0 = s.indexOf('<div role="group" aria-label="Window controls"');
const g1 = s.indexOf('<button aria-label="Hide library"');
must(g0 > 0 && g1 > g0, "window controls not found");
s = s.slice(0, g0) + s.slice(g1);

// plain state, as asked earlier: no open menu, no open Aa panel, no hover, Aa not pressed
const m0 = s.indexOf("<!-- Row menu");
const end = s.indexOf("</div>\n</x-dc>");
must(m0 > 0 && end > m0, "row menu not found");
s = s.slice(0, m0) + s.slice(end);

const p0 = s.indexOf("<!-- Format panel");
const p1 = s.indexOf("<!-- Floating writing tools -->");
must(p0 > 0 && p1 > p0, "format panel not found");
s = s.slice(0, p0) + s.slice(p1);

const aa = '<button aria-label="Format" aria-pressed="true" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: #FBEFF0; color: #9E3B4F;';
must(s.includes(aa), "Aa button not found");
s = s.replace(aa, '<button aria-label="Format" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: transparent; color: inherit;');

const hv = "{ open: true, folder: true, hover: true }";
must(s.includes(hv), "hover row not found");
s = s.replace(hv, "{ open: true, folder: true }");

writeFileSync(`${dir}/Web.dc.html`, s);
console.log("ok", s.length, (s.match(/Window controls/g) || []).length, (s.match(/role="menu"/g) || []).length);
