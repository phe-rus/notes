import { readFileSync, writeFileSync } from "node:fs";
const f = "/home/laniina/projects/notes/snapshots/canvas/project/Main.dc.html";
let s = readFileSync(f, "utf8");
const rep = (a: string, b: string) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 70)); s = s.replace(a, b); };
// + only on the hovered row (the later display:grid was overriding the hover rule)
rep('<button aria-label="Add inside" style="display: {{r.hoverDisplay}}; width: 22px; height: 22px; border: 0; border-radius: 11px; background: transparent; color: inherit; display: grid; place-items: center">',
    '<button aria-label="Add inside" style="display: {{r.plusDisplay}}; width: 22px; height: 22px; border: 0; border-radius: 11px; background: transparent; color: inherit; place-items: center">');
rep("hoverDisplay: o.hover ? 'flex' : 'none',", "hoverDisplay: o.hover ? 'flex' : 'none',\nplusDisplay: o.hover ? 'grid' : 'none',");
// concentric radii: panel = inner capsule 22 + padding 12
rep("padding: 12px; border-radius: 30px; background: rgba", "padding: 12px; border-radius: 34px; background: rgba");
// Apple continuous corners (squircle) on the large surfaces, ignored where unsupported
s = s.replace("overflow: hidden; border-radius: 26px; box-shadow: 0 0 0 0.5px", "overflow: hidden; border-radius: 26px; corner-shape: squircle; box-shadow: 0 0 0 0.5px");
s = s.replace(/(<main style="[^"]*?border-radius: 14px;)/, "$1 corner-shape: squircle;");
s = s.replace(/(<aside aria-label="Details" style="[^"]*?border-radius: 14px;)/, "$1 corner-shape: squircle;");
s = s.replace(/(<div role="menu"[^>]*?border-radius: 14px;)/, "$1 corner-shape: squircle;");
s = s.replace(/(<div role="dialog" aria-label="Format"[^>]*?border-radius: 34px;)/, "$1 corner-shape: squircle;");
writeFileSync(f, s);
console.log("ok", (s.match(/corner-shape: squircle/g) || []).length);
