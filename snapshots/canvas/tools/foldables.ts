// Foldable boards: dual-screen (two panels + hinge) and folding tablet (cover + inner + flex mode).
// Usage: bun snapshots/canvas/tools/foldables.ts   (then bun tools/normalize.ts, bun tools/reorg.ts)
import { writeFileSync } from "node:fs";
const OUT = "/home/laniina/projects/notes/snapshots/canvas/project";

const svg = (d: string, s = 20, w = 1.8, fill = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
const I = {
  back: "M15 6l-6 6 6 6", more: "M5 12h.01M12 12h.01M19 12h.01",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M9.5 13h5M9.5 16.5h5", table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z", board: "M4 4h16v16H4zM9 4v16M4 10h16",
  cake: "M4 20h16M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M8 12V9M12 12V8M16 12V9", pen: "M4 20l4-1 11-11-3-3L5 16zM14 7l3 3",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", compose: "M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6M17.5 3.5l3 3L12 15l-4 1 1-4z",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7", hist: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2",
  sigma: "M18 5H6l6 7-6 7h12", fmt: "M5 6V4h14v2M12 4v16M9 20h6", chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", filter: "M3 5h18l-7 8v6l-4-2v-4z",
  play: "M8 5l11 7-11 7z", back15: "M4 12a8 8 0 1 1 2.5 5.8M4 20v-4h4", fwd15: "M20 12a8 8 0 1 0-2.5 5.8M20 20v-4h-4",
  book: "M6 4h11a1 1 0 0 1 1 1v14H7a2 2 0 0 0-2 2V5a1 1 0 0 1 1-1zM5 19a2 2 0 0 1 2-2h11", list: "M4 7h16M4 12h16M4 17h10",
  unfold: "M4 9l4-4 4 4M12 15l4 4 4-4M8 5v8M16 19v-8", plus: "M12 5v14M5 12h14", chev: "M9 6l6 6-6 6",
};
const T = {
  note: { tint: "#EFEBE2", ink: "#6B6458", icon: I.doc, label: "Note" },
  sheet: { tint: "#E6F1E8", ink: "#248A3D", icon: I.table, label: "Sheet" },
  pass: { tint: "#E8EEF6", ink: "#4B7BB5", icon: I.lock, label: "Pass" },
  canvas: { tint: "#EEE8F6", ink: "#7A5BB5", icon: I.board, label: "Canvas" },
  date: { tint: "#E3F1EF", ink: "#2F7F78", icon: I.cake, label: "Date" },
} as const;
type K = keyof typeof T;
const mono = "font-family:ui-monospace,'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums";
const serif = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const G = "#248A3D";
const circ = `width:44px;height:44px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(253,252,249,.92);color:#1C1C1E;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)`;
const ico = (d: string, label: string, on = false) => `<button aria-label="${label}" style="width:40px;height:40px;border:0;border-radius:50%;display:grid;place-items:center;background:${on ? "#FBEFF0" : "transparent"};color:${on ? "#9E3B4F" : "#1C1C1E"}">${svg(d, 20)}</button>`;

function page(w: number, h: number, title: string, body: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width:${w}px;height:${h}px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:#F3EFE6;color:#1C1C1E;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:22px">
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}

// ── building blocks ──
const tile = (k: K, s = 40) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:12px;corner-shape:squircle;display:grid;place-items:center;background:${T[k].tint};color:${T[k].ink}">${svg(T[k].icon, Math.round(s * 0.5))}</span>`;
const tag = (k: K) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;font-weight:600;color:${T[k].ink}">${svg(T[k].icon, 11, 2.2)}${T[k].label}</span>`;
type R = { k: K; t: string; s: string; w: string; sel?: boolean };
const LIST: R[] = [
  { k: "sheet", t: "December", s: "$214 left of $2,744", w: "3h" },
  { k: "pass", t: "Lumen Bank", s: "••••••••• · la.niina", w: "3d" },
  { k: "canvas", t: "Kitchen plan", s: "3 frames · 11 stickies · 1 blocker", w: "Today" },
  { k: "date", t: "Maya's birthday", s: "Dec 16 · in 12 days", w: "Today" },
  { k: "note", t: "The caravan left before the heat", s: "The dunes were still the colour of ash and the camels walked", w: "Today", sel: true },
  { k: "sheet", t: "Q4 forecast", s: "3 tabs · profit $9,630 · margin 31%", w: "Sun" },
  { k: "note", t: "Ideas for the garden", s: "Raised beds along the south wall, herbs near the door", w: "Sat" },
];
const rowsHtml = (rs: R[]) => `<div style="border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB">${rs.map((r, i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}display:flex;gap:12px;padding:11px 14px 11px 12px;align-items:flex-start;${r.sel ? "background:#F3EDE0" : ""}">${tile(r.k)}<div style="flex:1;min-width:0"><div style="display:flex;gap:8px;align-items:baseline"><span style="flex:1;min-width:0;font-size:16px;line-height:21px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.t}</span><span style="font-size:13px;color:#6B6458">${r.w}</span></div><div style="font-size:14px;line-height:19px;color:#6B6458;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.s}</div><div style="margin-top:2px">${tag(r.k)}</div></div></div>`).join("")}</div>`;
const chip = (t: string, on = false) => `<span style="height:32px;padding:0 13px;flex-shrink:0;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;background:${on ? "#1C1C1E" : "#FDFCF9"};color:${on ? "#fff" : "#3A362F"};box-shadow:${on ? "none" : "0 0 0 1px #E3DCCB inset"}">${t}</span>`;
const searchPill = `<div style="height:44px;display:flex;align-items:center;gap:10px;padding:0 16px;border-radius:999px;background:rgba(253,252,249,.94);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 4px 14px rgba(40,30,0,.08);color:#6B6458;font-size:16px;flex:1">${svg(I.search, 19)}Search</div>`;

// Library pane (list of mixed-type notes)
const libraryPane = (w: number, h: number, extra = "") => `<section style="width:${w}px;height:${h}px;box-sizing:border-box;padding:20px 20px 0;display:flex;flex-direction:column;overflow:hidden;position:relative">
<div style="display:flex;align-items:center;justify-content:space-between;height:44px"><div style="font-size:30px;line-height:36px;font-weight:700;letter-spacing:-.3px">Home</div><div style="display:flex;gap:8px"><button aria-label="New note" style="${circ};background:#FBEFF0;color:#9E3B4F">${svg(I.compose)}</button></div></div>
<div style="font-size:14px;line-height:19px;color:#6B6458;margin-top:2px">9 notes · 5 types</div>
<div style="margin:12px 0 12px;display:flex;gap:8px;overflow:hidden">${chip("All", true)}${chip("Notes")}${chip("Sheets")}${chip("Passes")}${chip("Canvases")}${chip("Dates")}</div>
${rowsHtml(LIST)}${extra}
<div style="position:absolute;left:20px;right:20px;bottom:20px;display:flex">${searchPill}</div>
</section>`;

// Note pane (serif writing)
const notePane = (w: number, h: number) => `<section style="width:${w}px;height:${h}px;box-sizing:border-box;display:flex;flex-direction:column;background:#FFFDF8;overflow:hidden">
<header style="height:60px;flex-shrink:0;padding:0 20px;display:flex;align-items:center;justify-content:space-between"><div style="display:flex;align-items:center;gap:10px;font-size:13px;color:#6B6458">${tile("note", 32)}<span>Fiction · The Salt Road · Chapter 3</span></div><div style="display:flex;gap:2px">${ico(I.hist, "History")}${ico(I.share, "Share")}${ico(I.more, "More")}</div></header>
<div style="flex:1;min-height:0;padding:8px 56px 0;overflow:hidden">
<h1 style="${serif};margin:0 0 14px;font-size:34px;line-height:40px;font-weight:500;letter-spacing:-.4px">The caravan left before the heat</h1>
${["The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time, because counting was the only part of the journey she could control.", "By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about.", "The first star came out over the dunes, and Imara stopped counting."].map((p) => `<p style="${serif};margin:0 0 18px;font-size:20px;line-height:32px;color:#24221F">${p}</p>`).join("")}
</div>
<div style="flex-shrink:0;height:60px;margin:0 20px 20px;padding:0 10px;display:flex;align-items:center;justify-content:space-between;border-radius:999px;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 8px 24px rgba(40,30,0,.1)"><span style="width:48px;height:40px;display:grid;place-items:center;font-size:17px;font-weight:600;border-radius:999px;background:#FBEFF0;color:#9E3B4F">Aa</span>${[I.list, I.table, "M10 14a4 4 0 0 0 5.5 0l3-3a4 4 0 0 0-5.5-5.5L11.5 7M14 10a4 4 0 0 0-5.5 0l-3 3a4 4 0 0 0 5.5 5.5L12.5 17", "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3", I.pen].map((d) => `<span style="width:44px;height:40px;display:grid;place-items:center">${svg(d, 21)}</span>`).join("")}</div>
</section>`;

// Spreadsheet pane
function sheetGrid(w: number, rh: number) {
  const cols = ["A", "B", "C", "D", "E", "F"];
  const data = [
    ["Item", "Q1", "Q2", "Q3", "Q4", "Total"], ["Subscriptions", "4,200", "4,650", "5,100", "5,400", "19,350"], ["Books", "1,150", "1,420", "1,980", "2,640", "7,190"],
    ["Services", "900", "750", "1,100", "1,300", "4,050"], ["Revenue", "6,250", "6,820", "8,180", "9,340", "30,590"], ["Payroll", "3,800", "3,800", "3,950", "3,950", "15,500"],
    ["Hosting", "420", "460", "520", "610", "2,010"], ["Marketing", "600", "750", "900", "1,200", "3,450"], ["Costs", "4,820", "5,010", "5,370", "5,760", "20,960"],
    ["Profit", "1,430", "1,810", "2,810", "3,580", "9,630"], ["Margin", "23%", "27%", "34%", "38%", "31%"],
  ];
  const bold = new Set([0, 4, 8, 9]);
  const cw = (i: number) => (i === 0 ? "flex:1.6;" : "flex:1;");
  const head = `<div style="display:flex;height:30px;background:#EFEBE2;border-bottom:1px solid #D9D2C1"><span style="width:36px;border-right:1px solid #D9D2C1"></span>${cols.map((c, i) => `<span style="${cw(i)}min-width:0;display:grid;place-items:center;font-size:12px;font-weight:600;border-right:1px solid #D9D2C1;${i >= 1 && i <= 4 ? `background:#DCEBDF;color:${G}` : "color:#6B6458"}">${c}</span>`).join("")}</div>`;
  const body = data.map((r, ri) => {
    const sel = ri === 4;
    return `<div style="display:flex;height:${rh}px;border-bottom:1px solid #EFEBE2;background:${ri === 0 ? "#F7F3EA" : "#FFFDF8"}"><span style="width:36px;flex-shrink:0;display:grid;place-items:center;font-size:12px;color:${sel ? G : "#9A9384"};background:${sel ? "#DCEBDF" : "#EFEBE2"};border-right:1px solid #D9D2C1">${ri + 1}</span>${r.map((c, ci) => {
      const num = ci > 0 && ri > 0;
      return `<span style="${cw(ci)}min-width:0;box-sizing:border-box;display:flex;align-items:center;justify-content:${num ? "flex-end" : "flex-start"};padding:0 12px;font-size:15px;${num ? mono + ";" : ""}font-weight:${bold.has(ri) ? 600 : 400};color:${ri === 9 && ci > 0 ? G : "#1C1C1E"};border-right:1px solid #EFEBE2;${sel && ci >= 1 && ci <= 4 ? "background:rgba(36,138,61,.12);" : ""}${sel && ci === 1 ? `box-shadow:inset 0 0 0 2px ${G};background:#fff;` : ""}">${c}</span>`;
    }).join("")}</div>`;
  }).join("");
  return `<div style="width:${w}px;box-sizing:border-box;border:1px solid #D9D2C1;border-radius:12px;corner-shape:squircle;overflow:hidden;background:#FFFDF8">${head}${body}</div>`;
}
const sheetPane = (w: number, h: number) => `<section style="width:${w}px;height:${h}px;box-sizing:border-box;display:flex;flex-direction:column;background:#FFFDF8;overflow:hidden">
<header style="height:60px;flex-shrink:0;padding:0 20px;display:flex;align-items:center;justify-content:space-between"><div style="display:flex;align-items:center;gap:12px">${tile("sheet", 32)}<span style="font-size:17px;font-weight:600">Q4 forecast</span><span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:600;background:#E6F1E8;color:${G}">Sheet</span></div><div style="display:flex;gap:2px">${ico(I.hist, "History")}${ico(I.share, "Share")}${ico(I.more, "More")}</div></header>
<div style="padding:0 20px;display:flex;align-items:center;gap:10px;height:44px"><span style="height:30px;padding:0 10px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:600;background:#E6F1E8;color:${G};${mono}">B5:E5</span><span style="flex:1;height:30px;border-radius:8px;background:#F3EFE6;display:flex;align-items:center;padding:0 12px;${mono};font-size:14px"><span style="color:${G};font-weight:600;margin-right:8px">fx</span>=SUM(B2:B4)</span></div>
<div style="padding:8px 20px 0">${sheetGrid(w - 40, 42)}</div>
<div style="margin:auto 0 0;height:48px;padding:0 20px;display:flex;align-items:center;gap:8px;border-top:1px solid #EFEBE2;background:#FDFCF9"><span style="height:30px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;background:#E6F1E8;color:${G}">Revenue</span><span style="padding:0 12px;font-size:14px;color:#6B6458">Costs</span><span style="padding:0 12px;font-size:14px;color:#6B6458">Summary</span></div>
</section>`;
const chartPane = (w: number, h: number) => {
  const bars = [6250, 6820, 8180, 9340];
  return `<section style="width:${w}px;height:${h}px;box-sizing:border-box;padding:20px;display:flex;flex-direction:column;gap:14px;overflow:hidden">
<div style="display:flex;gap:8px">${[[I.sigma, "Sum"], [I.fmt, "Format"], [I.chart, "Chart"], [I.filter, "Filter"]].map(([d, t], i) => `<span style="height:36px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:7px;font-size:14px;font-weight:600;background:${i === 2 ? "#E6F1E8" : "#EFEBE2"};color:${i === 2 ? G : "#1C1C1E"}">${svg(d, 16)}${t}</span>`).join("")}</div>
<div style="border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:#FDFCF9;padding:18px 20px"><div style="font-size:14px;font-weight:600;color:#6B6458">Revenue by quarter</div><div style="margin-top:14px;display:flex;align-items:flex-end;gap:18px;height:220px">${bars.map((b, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end"><span style="${mono};font-size:13px;color:#6B6458">${b.toLocaleString("en-US")}</span><i style="display:block;width:100%;height:${Math.round((b / 9340) * 160)}px;border-radius:10px 10px 3px 3px;background:${i === 3 ? G : "rgba(36,138,61,.4)"}"></i><span style="font-size:12px;color:#6B6458">Q${i + 1}</span></div>`).join("")}</div></div>
<div style="border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:#FDFCF9;padding:14px 20px"><div style="font-size:14px;font-weight:600;color:#6B6458;margin-bottom:4px">Number format</div>${[["Category", "Number"], ["Decimals", "0"], ["Separator", "1,000"], ["Negative", "−1,000"]].map(([a, b], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}display:flex;justify-content:space-between;min-height:40px;align-items:center;font-size:15px"><span style="color:#6B6458">${a}</span><span style="font-weight:500">${b}</span></div>`).join("")}</div>
<div style="display:flex;gap:20px;padding:0 6px;font-size:14px;color:#6B6458">${[["Sum", "30,590"], ["Average", "7,648"], ["Count", "4"]].map(([a, b]) => `<span>${a} <b style="color:#1C1C1E;${mono}">${b}</b></span>`).join("")}</div>
</section>`;
};

// Book pages (Apple Books-style spread)
const PAGES = [
  ["The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time, because counting was the only part of the journey she could control.", "By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about.", "Hamid rode at the back, as he always did, watching the line of the caravan the way a shepherd watches weather."],
  ["“We will not reach it tonight,” he said, when she dropped back beside him.", "“We will reach it tomorrow,” she said. “That is not the same thing, and it is better.”", "He laughed, the first time in three days, and the sound carried further than either of them expected across the flat grey sand."],
];
const pageHtml = (n: number, paras: string[], first: boolean, fs: number) => `<div style="flex:1;min-width:0;height:100%;box-sizing:border-box;padding:56px 52px 40px;display:flex;flex-direction:column;background:linear-gradient(${first ? "90deg,#FFFDF8 88%,#F1ECDD" : "270deg,#FFFDF8 88%,#F1ECDD"});overflow:hidden">${first ? `<div style="${serif};font-size:13px;letter-spacing:.5px;color:#8A8372;margin-bottom:22px">THE SALT ROAD</div><h2 style="${serif};margin:0 0 22px;font-size:${fs + 12}px;line-height:${fs + 18}px;font-weight:500">Chapter 3<br>The caravan left before the heat</h2>` : `<div style="${serif};font-size:13px;letter-spacing:.5px;color:#8A8372;margin-bottom:22px;text-align:right">CHAPTER 3</div>`}${paras.map((p) => `<p style="${serif};margin:0 0 ${fs - 2}px;font-size:${fs}px;line-height:${fs + 12}px;color:#24221F;text-indent:${first ? 0 : 0}px">${p}</p>`).join("")}<div style="margin-top:auto;text-align:center;${serif};font-size:13px;color:#8A8372">${n}</div></div>`;
const spread = (w: number, h: number, fs: number) => `<div style="width:${w}px;height:${h}px;display:flex;border-radius:16px;corner-shape:squircle;overflow:hidden;box-shadow:0 0 0 1px #E3DCCB,0 18px 48px rgba(40,30,0,.14)">${pageHtml(24, PAGES[0], true, fs)}<div style="width:1px;background:#DDD6C6"></div>${pageHtml(25, PAGES[1], false, fs)}</div>`;
const readerBar = (w: number) => `<div style="width:${w}px;display:flex;align-items:center;gap:14px;height:44px"><span style="font-size:13px;color:#6B6458;${mono}">24–25</span><div style="flex:1;height:4px;border-radius:2px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:31%;height:100%;background:#D16988"></i></div><span style="font-size:13px;color:#6B6458">31% · 1 h 12 m left</span></div>`;
const readerTop = (w: number, left: string) => `<div style="width:${w}px;height:52px;display:flex;align-items:center;justify-content:space-between"><div style="display:flex;align-items:center;gap:8px"><button aria-label="Close" style="${circ}">${svg(I.back)}</button><span style="font-size:15px;color:#6B6458">${left}</span></div><div style="display:flex;gap:8px"><span style="${circ}">${svg(I.list, 20)}</span><span style="${circ}">${svg(I.search, 20)}</span><span style="${circ}">${svg(I.fmt, 20)}</span></div></div>`;

// Device chrome
const HINGE = 40;
const dualShell = (pw: number, h: number, left: string, right: string) => `<div style="position:absolute;inset:0;display:flex;background:#D9D2C1">
<div style="width:${pw}px;height:${h}px;background:#F3EFE6;overflow:hidden;position:relative">${left}</div>
<div style="width:${HINGE}px;height:${h}px;background:linear-gradient(90deg,#CFC7B3,#E6DFCC 50%,#CFC7B3);box-shadow:inset 0 0 12px rgba(40,30,0,.18)"></div>
<div style="width:${pw}px;height:${h}px;background:#FFFDF8;overflow:hidden;position:relative">${right}</div>
</div>`;

const DW = 720, DH = 960;
const out: Record<string, string> = {};

out["DuoNotes"] = page(DW * 2 + HINGE, DH, "Foldable · Dual-screen · Library + note", dualShell(DW, DH, libraryPane(DW, DH), notePane(DW, DH)));
out["DuoSheet"] = page(DW * 2 + HINGE, DH, "Foldable · Dual-screen · Spreadsheet", dualShell(DW, DH, sheetPane(DW, DH), chartPane(DW, DH)));
out["DuoBook"] = page(DW * 2 + HINGE, DH, "Foldable · Dual-screen · Book spread", `<div style="position:absolute;inset:0;background:#E9E3D3"></div><div style="position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;padding:24px 40px 0;box-sizing:border-box">${readerTop(DW * 2 + HINGE - 80, "The Salt Road · Chapter 3")}<div style="margin-top:12px;position:relative">${spread(DW * 2 + HINGE - 80, 760, 21)}<div style="position:absolute;left:50%;top:0;bottom:0;width:${HINGE}px;margin-left:-${HINGE / 2}px;background:linear-gradient(90deg,rgba(40,30,0,0),rgba(40,30,0,.16) 50%,rgba(40,30,0,0))"></div></div><div style="margin-top:14px">${readerBar(DW * 2 + HINGE - 80)}</div></div>`);

// Folding tablet
const CW = 393, CH = 852;
out["FoldCover"] = page(CW, CH, "Foldable · Folding tablet · Cover screen",
  `<div style="padding:16px 16px 0;display:flex;align-items:center;justify-content:space-between;height:60px"><span style="font-size:30px;font-weight:700;letter-spacing:-.3px">Home</span><span style="height:36px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;background:#EFEBE2;color:#3A362F">${svg(I.unfold, 16, 2)}Unfold for more</span></div><div style="padding:6px 16px 0">${rowsHtml(LIST.slice(0, 6))}</div><div style="position:absolute;left:16px;right:16px;bottom:24px;display:flex;gap:10px">${searchPill}<button aria-label="New note" style="width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;background:#FBEFF0;color:#9E3B4F">${svg(I.compose)}</button></div>`);

const IW = 1040, IH = 960;
const sideW = 360;
out["FoldInner"] = page(IW, IH, "Foldable · Folding tablet · Inner screen",
  `<div style="position:absolute;inset:0;display:flex"><div style="width:${sideW}px;height:${IH}px;border-right:1px solid #E3DCCB">${libraryPane(sideW, IH)}</div><div style="flex:1;height:${IH}px">${notePane(IW - sideW, IH)}</div></div>`);
out["FoldInnerBook"] = page(IW, IH, "Foldable · Folding tablet · Inner screen · Book",
  `<div style="position:absolute;inset:0;background:#E9E3D3"></div><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:20px 36px 0;box-sizing:border-box">${readerTop(IW - 72, "The Salt Road · Chapter 3")}<div style="margin-top:12px">${spread(IW - 72, 780, 19)}</div><div style="margin-top:12px">${readerBar(IW - 72)}</div></div>`);
// Flex mode: half-folded, content on the top half, controls on the bottom half.
const half = IH / 2;
out["FoldFlex"] = page(IW, IH, "Foldable · Folding tablet · Flex mode (listening)",
  `<div style="position:absolute;left:0;right:0;top:0;height:${half}px;background:#FFFDF8;padding:36px 120px 0;box-sizing:border-box;overflow:hidden"><div style="${serif};font-size:13px;letter-spacing:.5px;color:#8A8372;margin-bottom:18px">THE SALT ROAD · CHAPTER 3</div>${PAGES[0].slice(0, 2).map((p, i) => `<p style="${serif};margin:0 0 14px;font-size:24px;line-height:36px;color:${i ? "#24221F" : "#B7AE9C"}">${i ? `<span style="background:#F8E6EC">${p}</span>` : p}</p>`).join("")}</div>
<div style="position:absolute;left:0;right:0;top:${half - 10}px;height:20px;background:linear-gradient(180deg,rgba(40,30,0,.16),rgba(40,30,0,0) 50%,rgba(40,30,0,.14));z-index:2"></div>
<div style="position:absolute;left:0;right:0;top:${half}px;bottom:0;background:#F3EFE6;display:flex;flex-direction:column;align-items:center;padding-top:44px;box-sizing:border-box"><div style="width:88px;height:88px;border-radius:20px;corner-shape:squircle;background:linear-gradient(135deg,#E9B98A,#C4572F);display:grid;place-items:center;color:#fff">${svg(I.book, 40, 1.8)}</div><div style="margin-top:14px;font-size:20px;font-weight:600">Chapter 3 · The caravan left before the heat</div><div style="font-size:15px;color:#6B6458">The Salt Road · read by Amira Haddad</div><div style="width:620px;margin-top:22px;display:flex;align-items:center;gap:12px;font-size:13px;color:#6B6458;${mono}">12:08<div style="flex:1;height:5px;border-radius:3px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:34%;height:100%;background:#D16988"></i></div>−23:41</div><div style="margin-top:20px;display:flex;align-items:center;gap:34px"><span style="color:#3A362F">${svg(I.back15, 30)}</span><span style="width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:#D16988;color:#fff">${svg(I.play, 30, 1.8, "currentColor")}</span><span style="color:#3A362F">${svg(I.fwd15, 30)}</span></div></div>`);

for (const [name, html] of Object.entries(out)) writeFileSync(`${OUT}/${name}.dc.html`, html);
console.log("wrote", Object.keys(out).join(", "));
