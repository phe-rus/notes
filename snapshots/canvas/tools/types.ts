// Note-type identity system + browse boards + spreadsheet note (phone).
// Usage: bun snapshots/canvas/tools/types.ts
// Boards: PhoneFolderTypes (list), PhoneFolderTypesGallery, PhoneNoteSheet
import { writeFileSync } from "node:fs";

const OUT = "/home/laniina/projects/notes/snapshots/canvas/project";

// ── one registry: every note type gets a tint, an ink colour, an icon and a label ──
const svg = (d: string, s = 20, w = 1.8, fill = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
export const I = {
  back: "M15 6l-6 6 6 6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M9.5 13h5M9.5 16.5h5",
  table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
  board: "M4 4h16v16H4zM9 4v16M4 10h16",
  cake: "M4 20h16M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M8 12V9M12 12V8M16 12V9M8 6.5v.01M12 5.5v.01M16 6.5v.01",
  pen: "M4 20l4-1 11-11-3-3L5 16zM14 7l3 3",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  compose: "M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6M17.5 3.5l3 3L12 15l-4 1 1-4z",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  chev: "M9 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  sigma: "M18 5H6l6 7-6 7h12",
  fx: "M9 4c-2 0-3 1-3 3v10c0 2-1 3-3 3M3 10h6M13 10l6 8M19 10l-6 8",
  fmt: "M5 6V4h14v2M12 4v16M9 20h6",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  filter: "M3 5h18l-7 8v6l-4-2v-4z",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7",
  hist: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2",
};
export const T = {
  note: { tint: "#EFEBE2", ink: "#6B6458", icon: I.doc, label: "Note", plural: "Notes" },
  sheet: { tint: "#E6F1E8", ink: "#248A3D", icon: I.table, label: "Sheet", plural: "Sheets" },
  pass: { tint: "#E8EEF6", ink: "#4B7BB5", icon: I.lock, label: "Pass", plural: "Passes" },
  canvas: { tint: "#EEE8F6", ink: "#7A5BB5", icon: I.board, label: "Canvas", plural: "Canvases" },
  date: { tint: "#E3F1EF", ink: "#2F7F78", icon: I.cake, label: "Date", plural: "Dates" },
  draw: { tint: "#FBE9E1", ink: "#C4572F", icon: I.pen, label: "Drawing", plural: "Drawings" },
  form: { tint: "#F6ECD9", ink: "#B5731F", icon: I.receipt, label: "Form", plural: "Forms" },
} as const;
type K = keyof typeof T;
const mono = "font-family:ui-monospace,'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums";
const circ = `width:44px;height:44px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(253,252,249,.92);color:#1C1C1E;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)`;

function page(title: string, body: string) {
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
<div style="width:393px;height:852px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:#F3EFE6;color:#1C1C1E;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:22px">
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":393,"height":852}}'>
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

const tile = (k: K, s = 44) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:${s <= 32 ? 10 : 12}px;corner-shape:squircle;display:grid;place-items:center;background:${T[k].tint};color:${T[k].ink}">${svg(T[k].icon, Math.round(s * 0.5))}</span>`;
const typeTag = (k: K) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;font-weight:600;color:${T[k].ink}">${svg(T[k].icon, 11, 2.2)}${T[k].label}</span>`;

// ── shared chrome ──
const topBrowse = (label: string) =>
  `<div style="height:60px;padding:14px 16px 0;display:flex;align-items:center;justify-content:space-between"><button aria-label="Library" style="${circ}">${svg(I.back)}</button><button aria-label="View" style="${circ}">${svg(I.more, 20, 3)}</button></div>
<div style="padding:4px 20px 0"><div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">${label}</div><div style="font-size:15px;line-height:20px;color:#6B6458;margin-top:2px">9 notes · 7 types</div></div>`;
const chips = (active: "all" | K) => {
  const items: [string, string, K | null, number][] = [
    ["all", "All", null, 9], ["note", "Notes", "note", 2], ["sheet", "Sheets", "sheet", 2], ["pass", "Passes", "pass", 1],
    ["canvas", "Canvases", "canvas", 1], ["date", "Dates", "date", 1], ["draw", "Drawings", "draw", 1], ["form", "Forms", "form", 1],
  ];
  return `<div style="padding:14px 0 0;display:flex;gap:8px;overflow:hidden;padding-left:20px">${items
    .map(([id, name, k, n]) => {
      const on = id === active;
      const bg = on ? (k ? T[k].tint : "#1C1C1E") : "#FDFCF9";
      const fg = on ? (k ? T[k].ink : "#fff") : "#3A362F";
      return `<span style="height:34px;padding:0 12px;flex-shrink:0;border-radius:999px;display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;background:${bg};color:${fg};box-shadow:${on ? "none" : "0 0 0 1px #E3DCCB inset"}">${k ? `<span style="display:flex;color:${T[k].ink}">${svg(T[k].icon, 15, 2)}</span>` : ""}${name}<span style="font-weight:500;opacity:.6">${n}</span></span>`;
    })
    .join("")}</div>`;
};
const bottomBar = `<div style="position:absolute;left:0;right:0;bottom:0;height:120px;z-index:5;pointer-events:none;background:linear-gradient(rgba(243,239,230,0),#F3EFE6 70%)"></div>
<div style="position:absolute;left:16px;right:16px;bottom:24px;z-index:6;display:flex;gap:10px;align-items:center"><div style="flex:1;height:48px;display:flex;align-items:center;gap:10px;padding:0 16px;border-radius:999px;background:rgba(253,252,249,.94);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 6px 20px rgba(40,30,0,.1);color:#6B6458;font-size:17px">${svg(I.search)}Search</div><button aria-label="New note" style="width:48px;height:48px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:#FBEFF0;color:#9E3B4F;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)">${svg(I.compose)}</button></div>`;

// ── list rows with type-specific previews ──
type Row = { k: K; title: string; sub: string; extra?: string; when: string };
const dots = (n: number) => Array.from({ length: n }, () => "•").join("");
const rows: Record<string, Row> = {
  dec: { k: "sheet", title: "December", when: "3h", sub: "$214 left of $2,744", extra: `<span style="display:block;margin-top:5px;height:5px;border-radius:3px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:92%;height:100%;background:#248A3D"></i></span>` },
  bank: { k: "pass", title: "Lumen Bank", when: "3d", sub: `<span style="${mono};letter-spacing:1.5px">${dots(10)}</span> · la.niina` },
  kitchen: { k: "canvas", title: "Kitchen plan", when: "Today", sub: "3 frames · 11 stickies · 1 blocker", extra: `<span style="display:flex;gap:4px;margin-top:5px">${["#FBE9A8", "#CFE6D4", "#F9D3DC", "#D6E2F3", "#FBE9A8"].map((c) => `<i style="width:20px;height:12px;border-radius:3px;background:${c}"></i>`).join("")}</span>` },
  maya: { k: "date", title: "Maya's birthday", when: "Today", sub: "Dec 16 · in 12 days · 14 coming" },
  garden: { k: "draw", title: "Garden sketch", when: "Today", sub: "3 layers · Pencil, ink" },
  tax: { k: "form", title: "2026 return", when: "Mon", sub: "Step 3 of 6 · est. refund $1,240", extra: `<span style="display:flex;gap:3px;margin-top:5px">${[1, 1, 1, 0, 0, 0].map((x) => `<i style="flex:1;height:4px;border-radius:2px;background:${x ? "#B5731F" : "#E3DCCB"}"></i>`).join("")}</span>` },
  q4: { k: "sheet", title: "Q4 forecast", when: "Sun", sub: "3 tabs · profit $9,630 · margin 31%" },
  ideas: { k: "note", title: "Ideas for the garden", when: "Sat", sub: "Raised beds along the south wall, herbs near the kitchen door" },
};
const rowHtml = (r: Row) =>
  `<div style="display:flex;gap:12px;padding:11px 14px 11px 12px;align-items:flex-start">${tile(r.k)}<div style="flex:1;min-width:0"><div style="display:flex;align-items:baseline;gap:8px"><span style="flex:1;min-width:0;font-size:17px;line-height:22px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.title}</span><span style="font-size:13px;color:#6B6458">${r.when}</span></div><div style="font-size:15px;line-height:20px;color:#6B6458;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.sub}</div>${r.extra ?? ""}<div style="margin-top:3px">${typeTag(r.k)}</div></div></div>`;
const group = (rs: Row[]) => `<div style="margin:0 16px;border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB">${rs.map((r, i) => (i ? `<div style="border-top:1px solid #EFEBE2;margin-left:68px">${rowHtml(r)}</div>`.replace('margin-left:68px"', 'margin-left:0"') : rowHtml(r))).join("")}</div>`;
const heading = (t: string, pin = false) => `<div style="padding:20px 20px 6px;font-size:20px;line-height:24px;font-weight:700;display:flex;align-items:center;gap:6px">${pin ? svg("M12 17v5M8 3h8l-1 7 3 4H6l3-4z", 15, 2) : ""}${t}</div>`;

function folderList() {
  return page(
    "Compact · Phone · Folder · Mixed types · List",
    topBrowse("Home") + chips("all") + heading("Pinned", true) + group([rows.dec, rows.bank]) + heading("Today") + group([rows.kitchen, rows.maya, rows.garden, rows.tax, rows.q4, rows.ideas]) + bottomBar
  );
}

// ── gallery thumbnails, one per type ──
const thumb = (k: K, inner: string) => `<div style="height:132px;border-radius:16px;corner-shape:squircle;overflow:hidden;background:${k === "note" ? "#FFFDF8" : T[k].tint};box-shadow:0 0 0 1px #E3DCCB inset;position:relative">${inner}</div>`;
const cap = (title: string, k: K) => `<div style="padding:8px 4px 0"><div style="font-size:15px;line-height:20px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</div><div style="margin-top:1px">${typeTag(k)}</div></div>`;
const cards: Record<string, string> = {
  dec: thumb("sheet", `<div style="padding:12px"><div style="${mono};font-size:26px;line-height:30px;font-weight:600;color:#1C1C1E">$214</div><div style="font-size:11px;color:#6B6458">left to spend</div><div style="margin-top:10px;height:6px;border-radius:3px;background:rgba(36,138,61,.2);overflow:hidden"><i style="display:block;width:92%;height:100%;background:#248A3D"></i></div><div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:3px">${Array.from({ length: 9 }, (_, i) => `<i style="height:10px;border-radius:2px;background:${i < 3 ? "rgba(36,138,61,.35)" : "rgba(255,255,255,.7)"}"></i>`).join("")}</div></div>`) + cap("December", "sheet"),
  bank: thumb("pass", `<div style="position:absolute;inset:14px 12px;border-radius:14px;background:#fff;box-shadow:0 2px 8px rgba(40,30,0,.1);padding:12px;display:flex;flex-direction:column;justify-content:space-between"><span style="color:#4B7BB5">${svg(I.lock, 22, 1.8)}</span><div><div style="${mono};letter-spacing:2px;font-size:16px;color:#4B7BB5">${dots(8)}</div><div style="font-size:11px;color:#6B6458;margin-top:2px">Encrypted</div></div></div>`) + cap("Lumen Bank", "pass"),
  kitchen: thumb("canvas", `<div style="position:absolute;inset:0;background-image:radial-gradient(#D5CDBB 1px,transparent 1px);background-size:12px 12px"><i style="position:absolute;left:12px;top:14px;width:70px;height:44px;border:1.5px dashed #7A5BB5;border-radius:8px"></i><i style="position:absolute;left:20px;top:22px;width:28px;height:20px;border-radius:4px;background:#FBE9A8"></i><i style="position:absolute;left:52px;top:28px;width:24px;height:18px;border-radius:4px;background:#CFE6D4"></i><i style="position:absolute;right:14px;top:34px;width:56px;height:42px;border:1.5px dashed #7A5BB5;border-radius:8px"></i><i style="position:absolute;right:22px;top:44px;width:36px;height:20px;border-radius:4px;background:#D6E2F3"></i><i style="position:absolute;left:28px;bottom:14px;width:100px;height:34px;border:1.5px dashed #7A5BB5;border-radius:8px"></i><i style="position:absolute;left:38px;bottom:22px;width:30px;height:18px;border-radius:4px;background:#F9D3DC"></i></div>`) + cap("Kitchen plan", "canvas"),
  maya: thumb("date", `<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div style="font-size:56px;line-height:56px;font-weight:700;letter-spacing:-2px;color:#2F7F78">12</div><div style="font-size:12px;color:#6B6458;margin-top:2px">days to go</div></div></div>`) + cap("Maya's birthday", "date"),
  garden: thumb("draw", `<svg width="100%" height="132" viewBox="0 0 160 132" fill="none" style="position:absolute;inset:0"><path d="M20 98c12-30 26-48 40-44s6 30 22 30 24-40 40-40" stroke="#C4572F" stroke-width="3" stroke-linecap="round"/><path d="M34 110c26 6 54 6 92-4" stroke="#1C1C1E" stroke-width="2" stroke-linecap="round" opacity=".6"/><circle cx="118" cy="34" r="12" stroke="#C4572F" stroke-width="2.5"/></svg>`) + cap("Garden sketch", "draw"),
  tax: thumb("form", `<div style="position:absolute;inset:0;display:grid;place-items:center"><div style="position:relative;width:76px;height:76px;display:grid;place-items:center"><svg width="76" height="76" viewBox="0 0 76 76" style="position:absolute;transform:rotate(-90deg)"><circle cx="38" cy="38" r="31" fill="none" stroke="rgba(181,115,31,.2)" stroke-width="8"/><circle cx="38" cy="38" r="31" fill="none" stroke="#B5731F" stroke-width="8" stroke-linecap="round" stroke-dasharray="195" stroke-dashoffset="97"/></svg><span style="font-size:15px;font-weight:700;color:#B5731F">3/6</span></div></div>`) + cap("2026 return", "form"),
  q4: thumb("sheet", `<div style="position:absolute;inset:10px;border-radius:8px;background:#fff;overflow:hidden;box-shadow:0 0 0 1px rgba(36,138,61,.25) inset"><div style="display:grid;grid-template-columns:20px repeat(4,1fr);height:100%">${Array.from({ length: 6 * 5 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5; const head = r === 0; const sel = r >= 2 && r <= 3 && c >= 2 && c <= 3; return `<i style="border-right:1px solid #E6EDE7;border-bottom:1px solid #E6EDE7;background:${head ? "#EAF3EC" : sel ? "rgba(36,138,61,.16)" : "transparent"}"></i>`; }).join("")}</div></div>`) + cap("Q4 forecast", "sheet"),
  ideas: thumb("note", `<div style="padding:12px"><div style="font-family:'Newsreader','New York',Georgia,serif;font-size:14px;line-height:18px;font-weight:600">Ideas for the garden</div><div style="margin-top:6px;display:flex;flex-direction:column;gap:5px">${[100, 92, 96, 70, 84].map((w) => `<i style="display:block;height:4px;width:${w}%;border-radius:2px;background:#DDD6C6"></i>`).join("")}</div></div>`) + cap("Ideas for the garden", "note"),
};
function folderGallery() {
  const order = ["dec", "bank", "kitchen", "maya", "garden", "tax", "q4", "ideas"];
  const grid = `<div style="margin:18px 16px 0;display:grid;grid-template-columns:1fr 1fr;gap:16px 14px">${order.map((k) => `<div>${cards[k]}</div>`).join("")}</div>`;
  return page("Compact · Phone · Folder · Mixed types · Gallery", topBrowse("Home") + chips("all") + grid + bottomBar);
}

// ── Spreadsheet note ──
function sheet() {
  const G = "#248A3D", GT = T.sheet.tint;
  const cols = ["A", "B", "C", "D", "E", "F"];
  const w = [92, 64, 64, 64, 64, 64];
  const data: (string | number)[][] = [
    ["Item", "Q1", "Q2", "Q3", "Q4", "Total"],
    ["Subscriptions", "4,200", "4,650", "5,100", "5,400", "19,350"],
    ["Books", "1,150", "1,420", "1,980", "2,640", "7,190"],
    ["Services", "900", "750", "1,100", "1,300", "4,050"],
    ["Revenue", "6,250", "6,820", "8,180", "9,340", "30,590"],
    ["Payroll", "3,800", "3,800", "3,950", "3,950", "15,500"],
    ["Hosting", "420", "460", "520", "610", "2,010"],
    ["Marketing", "600", "750", "900", "1,200", "3,450"],
    ["Costs", "4,820", "5,010", "5,370", "5,760", "20,960"],
    ["Profit", "1,430", "1,810", "2,810", "3,580", "9,630"],
    ["Margin", "23%", "27%", "34%", "38%", "31%"],
  ];
  const bold = new Set([0, 4, 8, 9]);
  const selRow = 4; // row 5: Revenue (index 4); selection B5:E5
  const colHead = `<div style="display:flex;height:26px;background:#EFEBE2;border-bottom:1px solid #D9D2C1"><span style="width:24px;border-right:1px solid #D9D2C1"></span>${cols.map((c, i) => `<span style="width:${w[i]}px;flex-shrink:0;display:grid;place-items:center;font-size:12px;font-weight:600;border-right:1px solid #D9D2C1;${i >= 1 && i <= 4 ? `background:#DCEBDF;color:${G}` : "color:#6B6458"}">${c}</span>`).join("")}</div>`;
  const grid = data
    .map((r, ri) => {
      const sel = ri === selRow;
      return `<div style="display:flex;height:36px;border-bottom:1px solid #EFEBE2;background:${ri === 0 ? "#F7F3EA" : "#FFFDF8"}"><span style="width:24px;flex-shrink:0;display:grid;place-items:center;font-size:11px;color:${sel ? G : "#9A9384"};background:${sel ? "#DCEBDF" : "#EFEBE2"};border-right:1px solid #D9D2C1">${ri + 1}</span>${r
        .map((cell, ci) => {
          const isNum = ci > 0 && ri > 0;
          const inSel = sel && ci >= 1 && ci <= 4;
          const active = sel && ci === 1;
          const color = ri === 9 && ci > 0 ? G : "#1C1C1E";
          return `<span style="width:${w[ci]}px;flex-shrink:0;box-sizing:border-box;display:flex;align-items:center;justify-content:${isNum ? "flex-end" : "flex-start"};padding:0 8px;font-size:14px;${isNum ? mono : ""};font-weight:${bold.has(ri) || ri === 0 ? 600 : 400};color:${color};border-right:1px solid #EFEBE2;white-space:nowrap;overflow:hidden;${inSel ? "background:rgba(36,138,61,.12);" : ""}${active ? `box-shadow:inset 0 0 0 2px ${G};background:#fff;` : ""}">${cell}</span>`;
        })
        .join("")}</div>`;
    })
    .join("");
  const selBox = ""; // selection is drawn through cell styles
  const top = `<div style="height:60px;padding:14px 16px 0;display:flex;align-items:center;justify-content:space-between"><button aria-label="Back" style="${circ}">${svg(I.back)}</button><div style="height:44px;box-sizing:border-box;padding:0 6px;display:flex;align-items:center;border-radius:999px;background:rgba(253,252,249,.92);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)">${[I.hist, I.share].map((d) => `<span style="width:44px;height:40px;display:grid;place-items:center">${svg(d)}</span>`).join("")}<span style="width:44px;height:40px;display:grid;place-items:center">${svg(I.more, 20, 3)}</span></div></div>`;
  const title = `<div style="padding:4px 20px 0;display:flex;align-items:center;gap:12px">${tile("sheet", 40)}<div style="min-width:0"><div style="font-size:24px;line-height:28px;font-weight:700;letter-spacing:-.3px">Q4 forecast</div><div style="font-size:13px;line-height:17px;color:#6B6458;display:flex;align-items:center;gap:5px">${typeTag("sheet")} · Revenue tab · saved</div></div></div>`;
  const fbar = `<div style="margin:12px 16px 0;display:flex;align-items:center;gap:8px"><span style="height:32px;padding:0 10px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:600;background:${GT};color:${G};${mono}">B5:E5</span><span style="flex:1;height:32px;border-radius:8px;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset;display:flex;align-items:center;padding:0 10px;${mono};font-size:14px"><span style="color:${G};font-weight:600;margin-right:8px">fx</span>=SUM(B2:B4)</span></div>`;
  const gridCard = `<div style="margin-top:12px;border-top:1px solid #D9D2C1;border-bottom:1px solid #D9D2C1;overflow:hidden;background:#FFFDF8">${colHead}${grid}</div>`;
  const status = `<div style="margin:10px 16px 0;height:34px;display:flex;align-items:center;gap:16px;padding:0 14px;border-radius:999px;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset;font-size:13px;color:#6B6458">${[["Sum", "30,590"], ["Average", "7,648"], ["Count", "4"]].map(([a, b]) => `<span>${a} <b style="color:#1C1C1E;${mono}">${b}</b></span>`).join("")}</div>`;
  const bars = [6250, 6820, 8180, 9340];
  const chart = `<div style="margin:10px 16px 0;border-radius:20px;corner-shape:squircle;background:#FDFCF9;border:1px solid #E3DCCB;padding:10px 14px 10px;display:flex;align-items:flex-end;gap:14px;height:92px"><div style="flex:1;display:flex;align-items:flex-end;gap:12px;height:100%">${bars.map((b, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;height:100%;justify-content:flex-end"><i style="display:block;width:100%;height:${Math.round((b / 9340) * 52)}px;border-radius:6px 6px 2px 2px;background:${i === 3 ? G : "rgba(36,138,61,.4)"}"></i><span style="font-size:11px;color:#6B6458">Q${i + 1}</span></div>`).join("")}</div><div style="width:96px;font-size:12px;line-height:16px;color:#6B6458"><b style="color:#1C1C1E;font-size:13px">Revenue by quarter</b><br>Column chart · live</div></div>`;
  const tabs = `<div style="position:absolute;left:0;right:0;bottom:0;z-index:6;background:rgba(253,252,249,.97);border-top:1px solid #E3DCCB;padding:8px 12px 26px;display:flex;align-items:center;gap:8px"><span style="height:34px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;background:${GT};color:${G}">Revenue</span><span style="height:34px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;color:#6B6458">Costs</span><span style="height:34px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;color:#6B6458">Summary</span><span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#6B6458">${svg(I.plus, 18, 2)}</span><span style="flex:1"></span>${[I.sigma, I.fmt, I.chart, I.filter].map((d) => `<span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#1C1C1E;background:#EFEBE2">${svg(d, 17, 1.8)}</span>`).join("")}</div>`;
  return page("Compact · Phone · Note · Spreadsheet", top + title + fbar + gridCard + status + chart + tabs + selBox);
}

// ── v2: follow the existing Apple-Notes-style list + 3-column gallery; thumbnails are the real documents ──
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
// Each document rendered at natural 300px width; callers scale it down.
const docs: Record<string, string> = {
  dec: `<div style="padding:14px 16px"><div style="font-size:20px;font-weight:700">December</div><div style="${mono};font-size:34px;line-height:40px;font-weight:600;margin-top:4px">$214</div><div style="font-size:13px;color:#6B6458">left to spend of $2,744</div><div style="margin-top:10px;height:7px;border-radius:4px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:92%;height:100%;background:#248A3D"></i></div>${[["Rent", "1,450", "1,450"], ["Groceries", "420", "318"], ["Transport", "160", "92"], ["Eating out", "200", "236"], ["Subscriptions", "64", "64"], ["Fun", "150", "70"]].map(([n, p, s]) => `<div style="display:flex;justify-content:space-between;font-size:14px;padding:5px 0;border-bottom:1px solid #EFEBE2;${mono}"><span style="font-family:inherit">${n}</span><span>${p}</span><span>${s}</span></div>`).join("")}</div>`,
  bank: `<div style="padding:14px 16px;background:#F3EFE6;height:100%;box-sizing:border-box"><div style="font-size:20px;font-weight:700">Lumen Bank</div><div style="margin-top:10px;border-radius:12px;background:#fff;padding:2px 12px;box-shadow:0 0 0 1px #E3DCCB inset">${[["Username", "la.niina"], ["Password", "•••••••••••••"], ["Website", "lumenbank.com"]].map(([a, b], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}padding:8px 0"><div style="font-size:11px;color:#6B6458">${a}</div><div style="font-size:15px;${a === "Password" ? "letter-spacing:2px;" : ""}">${b}</div></div>`).join("")}</div><div style="margin-top:10px;border-radius:12px;background:#fff;padding:10px 12px;box-shadow:0 0 0 1px #E3DCCB inset"><div style="font-size:11px;color:#6B6458">Verification code</div><div style="${mono};font-size:24px;letter-spacing:2px;color:#4B7BB5">482 913</div></div></div>`,
  kitchen: `<div style="position:relative;height:100%;background-color:#FFFDF8;background-image:radial-gradient(#D5CDBB 1px,transparent 1px);background-size:14px 14px"><div style="position:absolute;left:10px;top:12px;width:150px;height:124px;border:1.5px dashed #7A5BB5;border-radius:12px"><span style="position:absolute;left:10px;top:-9px;background:#FFFDF8;padding:0 6px;font-size:11px;font-weight:700;color:#7A5BB5">Layout</span></div><div style="position:absolute;left:20px;top:30px;width:62px;padding:6px 8px;border-radius:8px;background:#FBE9A8;font-size:11px;line-height:13px">Island seats 4</div><div style="position:absolute;left:90px;top:40px;width:62px;padding:6px 8px;border-radius:8px;background:#CFE6D4;font-size:11px;line-height:13px">Move sink</div><div style="position:absolute;left:36px;top:92px;width:100px;padding:6px 8px;border-radius:8px;background:#F9D3DC;font-size:11px;line-height:13px">Pantry door clears fridge?</div><div style="position:absolute;left:176px;top:50px;width:114px;height:96px;border:1.5px dashed #7A5BB5;border-radius:12px"><span style="position:absolute;left:10px;top:-9px;background:#FFFDF8;padding:0 6px;font-size:11px;font-weight:700;color:#7A5BB5">Budget</span></div><div style="position:absolute;left:186px;top:68px;width:92px;padding:6px 8px;border-radius:8px;background:#D6E2F3;font-size:11px;line-height:13px">Cabinets $9,400</div><div style="position:absolute;left:30px;top:168px;width:250px;height:80px;border:1.5px dashed #7A5BB5;border-radius:12px"><span style="position:absolute;left:10px;top:-9px;background:#FFFDF8;padding:0 6px;font-size:11px;font-weight:700;color:#7A5BB5">Timeline</span></div><div style="position:absolute;left:42px;top:190px;width:60px;padding:5px 7px;border-radius:8px;background:#CFE6D4;font-size:11px">Demo · wk 1</div><div style="position:absolute;left:112px;top:190px;width:72px;padding:5px 7px;border-radius:8px;background:#CFE6D4;font-size:11px">Plumbing · wk 2</div><div style="position:absolute;left:196px;top:190px;width:72px;padding:5px 7px;border-radius:8px;background:#F9D3DC;font-size:11px">Inspection</div></div>`,
  maya: `<div style="padding:18px 16px;background:#E3F1EF;height:100%;box-sizing:border-box"><div style="font-size:20px;font-weight:700">Maya's birthday</div><div style="font-size:13px;color:#2F7F78;margin-top:2px">Dec 16 · every year</div><div style="margin-top:12px;font-size:84px;line-height:84px;font-weight:700;letter-spacing:-4px;color:#2F7F78">12</div><div style="font-size:15px;color:#4A453C">days to go</div><div style="margin-top:14px;font-size:14px;color:#4A453C">14 coming · cake from Aldo's</div></div>`,
  garden: `<div style="position:relative;height:100%;background-color:#FFFDF8;background-image:radial-gradient(#E3DCCB 1px,transparent 1px);background-size:14px 14px"><svg width="300" height="280" viewBox="0 0 300 280" fill="none" style="position:absolute;inset:0"><path d="M24 210c24-60 52-96 80-88s12 60 44 60 48-80 80-80" stroke="#C4572F" stroke-width="5" stroke-linecap="round"/><path d="M40 238c52 12 108 12 190-8" stroke="#1C1C1E" stroke-width="3" stroke-linecap="round" opacity=".6"/><circle cx="236" cy="62" r="24" stroke="#C4572F" stroke-width="4"/><path d="M236 24v-8M236 108v8M198 62h-8M274 62h8" stroke="#C4572F" stroke-width="4" stroke-linecap="round"/></svg><div style="position:absolute;left:16px;top:12px;${SERIF};font-size:18px;color:#6B6458">Garden sketch</div></div>`,
  tax: `<div style="padding:14px 16px;background:#FFFDF8;height:100%;box-sizing:border-box"><div style="font-size:20px;font-weight:700">2026 return</div><div style="margin-top:8px;display:flex;gap:4px">${[1, 1, 1, 0, 0, 0].map((x) => `<i style="flex:1;height:6px;border-radius:3px;background:${x ? "#B5731F" : "#E3DCCB"}"></i>`).join("")}</div><div style="font-size:12px;color:#6B6458;margin-top:4px">Step 3 of 6 · Income</div>${[["Employer", "Lumen Co."], ["Wages", "$62,400"], ["Withheld", "$7,860"], ["Est. refund", "$1,240"]].map(([a, b], i) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #EFEBE2;font-size:14px"><span style="color:#6B6458">${a}</span><b style="${i > 0 ? mono : ""}">${b}</b></div>`).join("")}</div>`,
  q4: `<div style="padding:10px;background:#FFFDF8;height:100%;box-sizing:border-box"><div style="font-size:15px;font-weight:700;margin:2px 4px 6px">Q4 forecast</div><div style="border:1px solid #D9D2C1;border-radius:8px;overflow:hidden;font-size:12px;${mono}">${[["", "A", "B", "C", "D"], ["1", "Item", "Q1", "Q2", "Q3"], ["2", "Subs", "4,200", "4,650", "5,100"], ["3", "Books", "1,150", "1,420", "1,980"], ["4", "Services", "900", "750", "1,100"], ["5", "Revenue", "6,250", "6,820", "8,180"], ["6", "Payroll", "3,800", "3,800", "3,950"], ["7", "Costs", "4,820", "5,010", "5,370"], ["8", "Profit", "1,430", "1,810", "2,810"]].map((r, ri) => `<div style="display:flex;height:25px;border-bottom:1px solid #EFEBE2;background:${ri === 0 ? "#EFEBE2" : ri === 5 ? "rgba(36,138,61,.12)" : "#fff"};font-weight:${ri === 5 ? 700 : 400}">${r.map((c, ci) => `<span style="${ci === 0 ? "width:22px;background:#EFEBE2;color:#9A9384;" : ci === 1 ? "flex:1.5;" : "flex:1;text-align:right;"}padding:0 6px;display:flex;align-items:center;${ci > 1 ? "justify-content:flex-end;" : ""}border-right:1px solid #EFEBE2;box-sizing:border-box">${c}</span>`).join("")}</div>`).join("")}</div></div>`,
  ideas: `<div style="padding:14px 16px;background:#FFFDF8;height:100%;box-sizing:border-box;${SERIF}"><div style="font-size:21px;font-weight:600;color:#24221F;margin-bottom:6px">Ideas for the garden</div><div style="font-size:15px;line-height:21px;color:#4A453C">Raised beds along the south wall, herbs near the kitchen door. A bench under the fig tree. Water barrel on the east side, drip line to the beds. Ask Noor about the cuttings.</div></div>`,
};
const scaled = (key: string, w: number, h: number, natH = 300) => `<div style="width:${w}px;height:${h}px;overflow:hidden;position:relative;background:#FFFDF8"><div style="position:absolute;left:0;top:0;width:300px;height:${natH}px;transform:scale(${w / 300});transform-origin:0 0">${docs[key]}</div></div>`;

type Row2 = { key: string; k: K; title: string; when: string; prev: string; thumb?: boolean; dot?: string };
const ROWS: Record<"today" | "week", Row2[]> = {
  today: [
    { key: "dec", k: "sheet", title: "December", when: "3:12 PM", prev: "$214 left of $2,744", thumb: true },
    { key: "kitchen", k: "canvas", title: "Kitchen plan", when: "2:40 PM", prev: "3 frames · 11 stickies · 1 blocker", thumb: true },
    { key: "maya", k: "date", title: "Maya's birthday", when: "1:05 PM", prev: "Dec 16 · in 12 days · 14 coming", thumb: true },
    { key: "ideas", k: "note", title: "Ideas for the garden", when: "11:32 AM", prev: "Raised beds along the south wall" },
  ],
  week: [
    { key: "bank", k: "pass", title: "Lumen Bank", when: "Wednesday", prev: "la.niina · 3 fields · code 482 913", thumb: true },
    { key: "tax", k: "form", title: "2026 return", when: "Tuesday", prev: "Step 3 of 6 · est. refund $1,240", thumb: true },
    { key: "q4", k: "sheet", title: "Q4 forecast", when: "Sunday", prev: "3 tabs · profit $9,630 · margin 31%", thumb: true },
    { key: "garden", k: "draw", title: "Garden sketch", when: "Saturday", prev: "3 layers · pencil and ink", thumb: true },
  ],
};
const rowV2 = (r: Row2) => `<div style="padding: 11px 16px 12px; display: flex; gap: 12px; align-items: center"><div style="flex:1;min-width:0;display: flex; flex-direction: column; gap: 2px"><span style="display: flex; align-items: center; gap: 6px; font-size: 17px; line-height: 22px; font-weight: 600"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${r.title}</span></span><span style="display: flex; gap: 8px; font-size: 15px; line-height: 20px; color: #6B6458"><span style="flex-shrink: 0">${r.when}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${r.prev}</span></span><span style="display: flex; align-items: center; gap: 5px; font-size: 13px; line-height: 18px; color: #6B6458"><span style="display:flex;color:${T[r.k].ink}">${svg(T[r.k].icon, 12, 2.2)}</span>${T[r.k].label} · Home</span></div>${r.thumb ? `<span style="flex-shrink:0;border-radius:8px;overflow:hidden;box-shadow:0 0 0 1px #E3DCCB;display:block">${scaled(r.key, 52, 52, 300)}</span>` : ""}</div>`;
const groupV2 = (rs: Row2[]) => `<div style="margin: 0 16px"><div style="border-radius: 20px; corner-shape: squircle; overflow: hidden; background: #FDFCF9; border: 1px solid #E3DCCB">${rs.map((r, i) => `<div style="${i ? "border-top: 1px solid #EFEBE2" : ""}">${rowV2(r)}</div>`).join("")}</div></div>`;
const topV2 = `<div style="height: 60px; padding: 14px 16px 0; display: flex; align-items: center; justify-content: space-between"><button aria-label="Library" style="${circ}">${svg(I.back)}</button><button aria-label="More" style="${circ}">${svg(I.more, 20, 3)}</button></div><div style="padding: 4px 20px 0"><div style="font-size: 34px; line-height: 41px; font-weight: 700; letter-spacing: -0.4px">Home</div><div style="font-size: 15px; line-height: 20px; color: #6B6458; margin-top: 2px">8 notes · 7 types</div></div>`;
const hd = (t: string, top = 20) => `<div style="padding: ${top}px 20px 4px; font-size: 20px; font-weight: 700">${t}</div>`;
function folderListV2() {
  return page("Compact · Phone · Folder · Mixed types · List", topV2 + hd("Today") + groupV2(ROWS.today) + hd("Previous 7 days") + groupV2(ROWS.week) + bottomBar);
}
const galCell = (r: Row2) => `<div style="display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0"><div style="width: 100%; height: 112px; box-sizing: border-box; overflow: hidden; border-radius: 16px; corner-shape: squircle; background: #FDFCF9; border: 1px solid #E3DCCB; position:relative">${scaled(r.key, 111, 112, 300)}<span style="position:absolute;right:5px;bottom:5px;width:18px;height:18px;border-radius:6px;display:grid;place-items:center;background:${T[r.k].tint};color:${T[r.k].ink};box-shadow:0 0 0 1px rgba(255,255,255,.8)">${svg(T[r.k].icon, 11, 2.2)}</span></div><span style="margin-top: 4px; max-width: 100%; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${r.title}</span><span style="font-size: 12px; color: #6B6458">${r.when}</span></div>`;
const galGrid = (rs: Row2[]) => `<div style="padding: 0 16px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 10px">${rs.map(galCell).join("")}</div>`;
function folderGalleryV2() {
  return page("Compact · Phone · Folder · Mixed types · Gallery", topV2 + hd("Today", 18) + galGrid(ROWS.today) + hd("Previous 7 days", 22) + galGrid(ROWS.week) + bottomBar);
}

// ── v3: build from the real Fiction boards so the chrome is exactly the same screen ──
import { readFileSync as rf } from "node:fs";
function fromFiction(src: "PhoneFolderList" | "PhoneFolderGallery", title: string, sub: string, mid: (parts: { folderPath: string }) => string) {
  const s = rf(`${OUT}/${src}.dc.html`, "utf8");
  const a = s.indexOf("</helmet>") + "</helmet>".length;
  const rootOpen = s.slice(a, s.indexOf("\n", a + 5) > 0 ? s.indexOf('">', a) + 2 : a);
  const bodyStart = s.indexOf('">', a) + 2;
  const todayIdx = s.indexOf('<div style="padding: 18px 20px 12px; font-size: 20px; font-weight: 700">Today') >= 0 ? s.indexOf('<div style="padding: 18px 20px 12px; font-size: 20px; font-weight: 700">Today') : s.indexOf('<div style="padding: 20px 20px 4px; font-size: 20px; font-weight: 700">Today');
  const bottomIdx = s.indexOf('<div style="position: absolute; left: 16px; right: 16px; bottom: 24px');
  const endIdx = s.indexOf("</x-dc>");
  let head = s.slice(bodyStart, todayIdx).replace(/>Fiction</, `>${title}<`).replace(/9 notes · 2 books/, sub);
  head = head.replace(/>The Salt Road</, ">Money<").replace(/>Reading list</, ">Plans<");
  const bottom = s.slice(bottomIdx, endIdx);
  const folderPath = I.folder;
  const full = s.slice(0, bodyStart) + head + mid({ folderPath }) + bottom + "</x-dc>" + s.slice(endIdx + 7);
  return full.replace(/<title>[^<]*<\/title>/, `<title>Compact · Phone · Folder · Mixed types · ${src === "PhoneFolderList" ? "List" : "Gallery"}</title>`);
}
const rowV3 = (r: Row2, fp: string) => `<div style="padding: 8px 16px 9px; display: flex; gap: 12px; align-items: center"><div style="flex:1;min-width:0;display: flex; flex-direction: column; gap: 1px"><span style="display: flex; align-items: center; gap: 6px; font-size: 17px; line-height: 22px; font-weight: 600"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${r.title}</span></span><span style="display: flex; gap: 8px; font-size: 15px; line-height: 20px; color: #6B6458"><span style="flex-shrink: 0">${r.when}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${r.prev}</span></span><span style="display: flex; align-items: center; gap: 5px; font-size: 13px; line-height: 18px; color: #6B6458"><svg width="12" height="12" viewBox="0 0 24 24" fill="#D16988" stroke="none" aria-hidden="true" style="flex-shrink: 0"><path d="${fp}"/></svg>Home</span></div>${r.thumb ? `<span style="flex-shrink:0;border-radius:8px;overflow:hidden;box-shadow:0 0 0 1px #E3DCCB;display:block">${scaled(r.key, 44, 44, 300)}</span>` : ""}</div>`;
const groupV3 = (rs: Row2[], fp: string) => `<div style="margin: 0 16px"><div style="border-radius: 20px; corner-shape: squircle; overflow: hidden; background: #FDFCF9; border: 1px solid #E3DCCB">${rs.map((r, i) => `<div style="${i ? "border-top: 1px solid #EFEBE2" : ""}">${rowV3(r, fp)}</div>`).join("")}</div></div>`;
function folderListV3() {
  return fromFiction("PhoneFolderList", "Home", "8 notes · 2 folders", ({ folderPath }) => hd("Today") + groupV3(ROWS.today, folderPath) + hd("Previous 7 days") + groupV3(ROWS.week, folderPath));
}
function folderGalleryV3() {
  return fromFiction("PhoneFolderGallery", "Home", "8 notes · 2 folders", () => hd("Today", 18) + galGrid(ROWS.today) + hd("Previous 7 days", 22) + galGrid(ROWS.week));
}

const out: Record<string, string> = {
  "PhoneFolderTypes.dc.html": folderListV3(),
  "PhoneFolderTypesGallery.dc.html": folderGalleryV3(),
  "PhoneNoteSheet.dc.html": sheet(),
};
for (const [f, h] of Object.entries(out)) writeFileSync(`${OUT}/${f}`, h);
console.log("wrote", Object.keys(out).join(", "));

// ── propagate the registry into existing boards ──
// 1. Empty note: "Start as" picker offers every type (was 4: Note, Book, Budget, Pass).
// 2. Search: filter chip "Budgets" -> "Sheets".
import { readFileSync } from "node:fs";
{
  const f = `${OUT}/PhoneNoteEmpty.dc.html`;
  let s = readFileSync(f, "utf8");
  const head = "Start as</div>";
  const a = s.indexOf(head);
  if (a < 0) throw new Error("Start as not found");
  const start = a + head.length;
  const endMark = "</button></div></div>";
  const end = s.indexOf(endMark, start);
  if (end < 0) throw new Error("picker end not found");
  const regionEnd = end + "</button></div>".length;
  const picks: [string, string, string, string, string][] = [
    ["Note", "Plain writing", T.note.tint, T.note.ink, T.note.icon],
    ["Book", "Chapters", "#F7E3E5", "#9E3B4F", "M6 4h11a1 1 0 0 1 1 1v14H7a2 2 0 0 0-2 2V5a1 1 0 0 1 1-1zM5 19a2 2 0 0 1 2-2h11"],
    ["Sheet", "Tables, budgets", T.sheet.tint, T.sheet.ink, T.sheet.icon],
    ["Pass", "Secrets", T.pass.tint, T.pass.ink, T.pass.icon],
    ["Canvas", "Plan visually", T.canvas.tint, T.canvas.ink, T.canvas.icon],
    ["Date", "Birthdays, events", T.date.tint, T.date.ink, T.date.icon],
    ["Drawing", "Sketch", T.draw.tint, T.draw.ink, T.draw.icon],
    ["Form", "Taxes, forms", T.form.tint, T.form.ink, T.form.icon],
  ];
  const grid = `<div data-type-picker style="margin-top: 8px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px">${picks
    .map(([name, sub, tint, ink, icon], i) => {
      const on = i === 0;
      return `<button aria-pressed="${on}" style="min-width: 0; padding: 9px 2px 8px; border: 0; border-radius: 16px; corner-shape: squircle; display: flex; flex-direction: column; align-items: center; gap: 5px; background: ${on ? "#FDFCF9" : "transparent"}; box-shadow: ${on ? "0 0 0 1.5px #D16988, 0 2px 8px rgba(40, 30, 0, 0.08)" : "0 0 0 1px #E3DCCB inset"}; color: #1C1C1E"><span style="width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center; background: ${tint}; color: ${ink}">${svg(icon, 20)}</span><span style="font-size: 13px; font-weight: 600; line-height: 16px">${name}</span><span style="font-size: 10.5px; line-height: 13px; color: #6B6458; margin-top: -3px; white-space: nowrap">${sub}</span></button>`;
    })
    .join("")}</div>`;
  s = s.slice(0, start) + grid + s.slice(regionEnd);
  writeFileSync(f, s);

  const g = `${OUT}/PhoneSearch.dc.html`;
  const t = readFileSync(g, "utf8");
  if (t.includes("Budgets")) writeFileSync(g, t.split("Budgets").join("Sheets"));
  console.log("patched PhoneNoteEmpty, PhoneSearch");
}
