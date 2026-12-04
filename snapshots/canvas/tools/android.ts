import { readFileSync, writeFileSync } from "node:fs";
const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
let s = readFileSync(`${dir}/Tablet.dc.html`, "utf8");
const must = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const swap = (a: string, b: string) => { must(s.includes(a), "missing: " + a.slice(0, 60)); s = s.replace(a, b); };

swap("<title>iPad landscape · note editor</title>", "<title>Android tablet · note editor</title>");
swap("width: 1194px; height: 834px;", "width: 1280px; height: 800px;");
swap("width: 320px;", "width: 304px;");

// Android has a system back: drop the in-app forward arrow
const f0 = s.indexOf('<button aria-label="Forward"');
must(f0 > 0, "forward");
s = s.slice(0, f0) + s.slice(s.indexOf("</button>\n", f0) + "</button>\n".length);

// extended FAB, tonal, Android's primary create action
const fab = `<button aria-label="New note" style="position: absolute; right: 32px; bottom: 32px; z-index: 6; height: 56px; padding: 0 22px 0 18px; border: 0; border-radius: 18px; corner-shape: squircle; display: flex; align-items: center; gap: 12px; background: #FBEFF0; color: #9E3B4F; font-family: inherit; font-size: 16px; font-weight: 600; box-shadow: 0 0 0 0.5px rgba(158, 59, 79, 0.18), 0 6px 20px rgba(40, 30, 0, 0.16)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>New note</button>
`;
const end = s.lastIndexOf("</div>\n</x-dc>");
must(end > 0, "root close");
s = s.slice(0, end) + fab + s.slice(end);
writeFileSync(`${dir}/Android.dc.html`, s);

// ---- arrange the canvas in rows by device family
const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
cfg.boards["Android.dc.html"] = { x: 0, y: 0, w: 1280, h: 800, title: "Medium · Android tablet · Note editor" };
const rows: string[][] = [
  ["Main.dc.html", "Gallery.dc.html", "List.dc.html"],          // Desktop
  ["Web.dc.html"],                                               // Web desktop
  ["Tablet.dc.html", "Portrait.dc.html", "PortraitLibrary.dc.html"], // iPad
  ["Android.dc.html"],                                           // Android tablet
];
let y = 0;
for (const r of rows) {
  let x = 0, h = 0;
  for (const n of r) { const b = cfg.boards[n]; b.x = x; b.y = y; x += b.w + 100; h = Math.max(h, b.h); }
  y += h + 220;
}
cfg.order = rows.flat();
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("ok", cfg.order.map((n: string) => `${n}@${cfg.boards[n].x},${cfg.boards[n].y}`).join(" "));
