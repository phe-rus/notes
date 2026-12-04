import { readFileSync, writeFileSync } from "node:fs";

const f = "/home/laniina/projects/notes/snapshots/canvas/project/Web.dc.html";
let s = readFileSync(f, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};

// 1. open row menu (last popover before the closing tags)
const m0 = s.indexOf("<!-- Row menu");
const tail = "</div>\n</div>\n</div>\n</x-dc>";
const m1 = s.indexOf(tail);
must(m0 > 0 && m1 > m0, "row menu not found");
s = s.slice(0, m0) + s.slice(m1 + "</div>\n".length);

// 2. open Aa panel
const p0 = s.indexOf("<!-- Format panel");
const p1 = s.indexOf("<!-- Floating writing tools -->");
must(p0 > 0 && p1 > p0, "format panel not found");
s = s.slice(0, p0) + s.slice(p1);

// 3. Aa button no longer pressed
const aa = '<button aria-label="Format" aria-pressed="true" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: #FBEFF0; color: #9E3B4F;';
must(s.includes(aa), "Aa button not found");
s = s.replace(aa, '<button aria-label="Format" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: transparent; color: inherit;');

// 4. no hovered row
const hv = "{ open: true, folder: true, hover: true }";
must(s.includes(hv), "hover row not found");
s = s.replace(hv, "{ open: true, folder: true }");

writeFileSync(f, s);
console.log("ok", s.length, (s.match(/role="menu"/g) || []).length, (s.match(/aria-label="Format"/g) || []).length);
