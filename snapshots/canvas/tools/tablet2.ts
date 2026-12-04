import { readFileSync, writeFileSync } from "node:fs";

const f = "/home/laniina/projects/notes/snapshots/canvas/project/Tablet.dc.html";
let s = readFileSync(f, "utf8");
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};
const swap = (a: string, b: string) => {
	must(s.includes(a), "missing: " + a.slice(0, 80));
	s = s.replace(a, b);
};

// --- sidebar: iPad-width, readable type, 40px rows, fade at the scroll edge
const n0 = s.indexOf('<nav aria-label="Library"');
const n1 = s.indexOf("</nav>") + "</nav>".length;
let nav = s.slice(n0, n1);
nav = nav.replace("width: 288px;", "width: 320px;");
nav = nav.split("font-size: 14px").join("font-size: 16px");
nav = nav.split("font-size: 15px").join("font-size: 16px");
nav = nav.split("font-size: 13px").join("font-size: 14px");
nav = nav.split("font-size: 12px").join("font-size: 13px");
nav = nav.split("height: 36px;").join("height: 40px;");
nav = nav.split('width="16" height="16"').join('width="19" height="19"');
const fade = "-webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent);";
const wrap = '<div style="flex: 1; min-height: 0; overflow-y: auto; margin: 0 -12px; padding: 0 12px">';
must(nav.includes(wrap), "scroll wrapper not found");
nav = nav.replace(wrap, wrap.replace('padding: 0 12px"', 'padding: 0 12px 28px; ' + fade + '"'));
s = s.slice(0, n0) + nav + s.slice(n1);

// --- header: one control height (36), larger title, 60 tall
const h0 = s.indexOf("<header");
const h1 = s.indexOf("</header>");
let hd = s.slice(h0, h1);
hd = hd.replace("height: 56px;", "height: 60px;");
hd = hd.replace("font-size: 15px; line-height: 20px; font-weight: 600", "font-size: 17px; line-height: 22px; font-weight: 600");
hd = hd.split("height: 28px;").join("height: 36px;");
hd = hd.split("border-radius: 14px;").join("border-radius: 18px;");
hd = hd.split("width: 40px; height: 40px;").join("width: 36px; height: 36px;");
hd = hd.split("border-radius: 20px;").join("border-radius: 18px;");
hd = hd.split("border-radius: 16px;").join("border-radius: 18px;");
hd = hd.replace("height: 30px; margin-left: 8px; padding: 0 14px; border: 0; border-radius: 15px;", "height: 36px; margin-left: 8px; padding: 0 16px; border: 0; border-radius: 18px;");
hd = hd.split("font-size: 13px").join("font-size: 14px");
hd = hd.replace("font-size: 14px; font-weight: 600\">Publish", "font-size: 15px; font-weight: 600\">Publish");
s = s.slice(0, h0) + hd + s.slice(h1);

// --- room for the home indicator under the paper
swap("margin: 12px 12px 12px 0;", "margin: 12px 12px 22px 0;");
swap("bottom: 6px; margin: 0 auto; width: 140px; height: 5px;", "bottom: 8px; margin: 0 auto; width: 140px; height: 5px;");

writeFileSync(f, s);
console.log("ok");
