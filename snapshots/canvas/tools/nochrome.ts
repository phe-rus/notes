import { readFileSync, writeFileSync } from "node:fs";

const f = "/home/laniina/projects/notes/snapshots/canvas/project/Web.dc.html";
let s = readFileSync(f, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};

// drop the browser frame: everything from its opening comment to the app root
const c0 = s.indexOf("<!-- Browser window -->");
const r0 = s.indexOf('<div style="width: 1440px; height: 816px;');
must(c0 > 0 && r0 > c0, "browser chrome not found");
s = s.slice(0, c0) + s.slice(r0);

// the browser frame's closing tag
const tail = "</div>\n</div>\n</x-dc>";
must(s.includes(tail), "closing tags not found");
s = s.replace(tail, "</div>\n</x-dc>");

// the app now fills the whole viewport
s = s.replace("height: 816px", "height: 900px");

writeFileSync(f, s);
console.log("ok", s.length, (s.match(/Browser window/g) || []).length, (s.match(/role="tab"/g) || []).length);
