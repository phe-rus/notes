import { readFileSync, writeFileSync } from "node:fs";

const f = "/home/laniina/projects/notes/snapshots/canvas/project/Tablet.dc.html";
let s = readFileSync(f, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};

// status bar
const a0 = s.indexOf("<!-- iPadOS status bar -->");
const a1 = s.indexOf("<!-- Library -->");
must(a0 > 0 && a1 > a0, "status bar not found");
s = s.slice(0, a0) + s.slice(a1);

// home indicator
const h0 = s.indexOf('<div aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 8px;');
must(h0 > 0, "home indicator not found");
const h1 = s.indexOf("</div>\n", h0) + "</div>\n".length;
s = s.slice(0, h0) + s.slice(h1);

// room it needed: top padding, bottom gap, device corners and hairline
must(s.includes("padding-top: 24px;"), "padding-top not found");
s = s.replace(" padding-top: 24px;", "");
must(s.includes("margin: 12px 12px 22px 0;"), "card margin not found");
s = s.replace("margin: 12px 12px 22px 0;", "margin: 12px 12px 12px 0;");
must(s.includes("border-radius: 18px; corner-shape: squircle; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.18);"), "device corners not found");
s = s.replace("border-radius: 18px; corner-shape: squircle; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.18);", "");

writeFileSync(f, s);
console.log("ok", (s.match(/status bar|Wi-Fi|100%|9:41/g) || []).length);
