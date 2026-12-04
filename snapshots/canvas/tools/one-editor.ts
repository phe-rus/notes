// One-editor redraw: replaces the per-type editor boards (Budget, Sheet, Plan, Tax, Birthday, Pass, Draw, Image)
// with boards that show ONE note holding any blocks, plus tags/links/graph/databases/capture.
// Usage: bun snapshots/canvas/tools/one-editor.ts   (then bun snapshots/canvas/tools/one-editor-register.ts)
import { readFileSync, writeFileSync } from "node:fs";

const DIR = "/home/laniina/projects/notes/snapshots/canvas/project";
const svg = (d: string, s = 20, w = 1.8, fill = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
const I = {
  back: "M15 6l-6 6 6 6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7",
  hist: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2",
  plus: "M12 5v14M5 12h14",
  check: "M4 7l1.5 1.5L8 6M4 15l1.5 1.5L8 14M12 7h8M12 15h8",
  circle: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  circleCheck: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8.5 12.5l2.5 2.5 4.5-5",
  table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14",
  link: "M10 14a4 4 0 0 0 5.5 0l3-3a4 4 0 0 0-5.5-5.5L11.5 7M14 10a4 4 0 0 0-5.5 0l-3 3a4 4 0 0 0 5.5 5.5L12.5 17",
  image: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM7.5 10a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M3 17l5-4 4 3 3-2 6 4",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  pen: "M4 20l1-4L17 4a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M9.5 13h5M9.5 16.5h5",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  sticker: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z",
  embed: "M5 4h14v11l-5 5H5zM14 20v-5h5",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  db: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  board: "M4 4h16v16H4zM9 4v16M4 10h16",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16",
  clip: "M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0M4 12h16M12 4c2.5 2.2 3.5 5 3.5 8s-1 5.8-3.5 8M12 4c-2.5 2.2-3.5 5-3.5 8s1 5.8 3.5 8",
  inbox: "M4 13l2-8h12l2 8M4 13v6h16v-6M4 13h5l1 2h4l1-2h5",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0",
  fx: "M9 4c-2 0-3 1-3 3v10c0 2-1 3-3 3M3 10h6M13 10l6 8M19 10l-6 8",
  chev: "M9 6l6 6-6 6",
  eraser: "M7 21h12M5 14l8-8 6 6-6 6H8z",
  lasso: "M12 4c-4.4 0-8 2-8 4.5S7.6 13 12 13s8-2 8-4.5S16.4 4 12 4zM12 13c0 3-2 4-3 6",
};
const rd = (n: string) => readFileSync(`${DIR}/${n}.dc.html`, "utf8");
const EDIT_TOP = rd("PhoneNoteEmpty").split("\n").find((l) => l.startsWith('<div style="position: relative; z-index: 5; height: 60px;'))!;
const ORIG_TB = rd("PhoneNote").split("\n").find((l) => l.startsWith('<div style="position: absolute; left: 16px; right: 16px; bottom: 24px;'))!;
const PINK = "#D16988", BEIGE = "#F3EFE6";
const PAPER = "#FFFDF8", CARD = "#FDFCF9", LINE = "#E3DCCB", SOFT = "#EFEBE2", INK = "#1C1C1E", MUT = "#6B6458", ROSE = "#9E3B4F", ROSET = "#FBEFF0";
const serif = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const mono = "font-family:ui-monospace,'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums";
const T = {
  note: ["#EFEBE2", "#6B6458"], sheet: ["#E6F1E8", "#248A3D"], pass: ["#E8EEF6", "#4B7BB5"], canvas: ["#EEE8F6", "#7A5BB5"],
  date: ["#E3F1EF", "#2F7F78"], draw: ["#FBE9E1", "#C4572F"], form: ["#F6ECD9", "#B5731F"],
} as const;
const PEN = "#2F4A8A";

// ───────────── building blocks (shared by phone and wide boards) ─────────────
const tag = (t: string) => `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:500;background:${SOFT};color:${MUT}">${svg(I.tag, 12, 2)}${t}</span>`;
const chip = (kind: keyof typeof T, label: string) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;font-weight:600;color:${T[kind][1]}">${label}</span>`;
const sel = (label: string, inner: string, extra = "") =>
  `<div style="position:relative;border-radius:14px;corner-shape:squircle;box-shadow:0 0 0 2px ${PINK};${extra}"><span style="position:absolute;left:10px;top:-11px;z-index:3;height:20px;padding:0 8px;border-radius:10px;display:inline-flex;align-items:center;font-size:11px;font-weight:600;color:#fff;background:${PINK}">${label}</span>${inner}</div>`;
let BFS = 19, BLH = 30, TFS = 30, TLH = 36;
const para = (t: string, mt = 0) => `<p style="margin:${mt}px 0 0;${serif};font-size:${BFS}px;line-height:${BLH}px;color:#24221F">${t}</p>`;
const h = (t: string) => `<div style="${serif};font-size:${TFS}px;line-height:${TLH}px;font-weight:500;letter-spacing:-.3px;margin:8px 0 12px">${t}</div>`;
const checkRow = (done: boolean, t: string, meta = "") =>
  `<div style="display:flex;align-items:center;gap:10px;min-height:34px"><span style="color:${done ? PINK : "#B9B09C"}">${svg(done ? I.circleCheck : I.circle, 22, 1.8)}</span><span style="flex:1;${serif};font-size:${BFS}px;line-height:${BLH - 2}px;color:${done ? "#9A9384" : "#24221F"};${done ? "text-decoration:line-through" : ""}">${t}</span>${meta ? `<span style="height:22px;padding:0 8px;border-radius:11px;display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;background:${ROSET};color:${ROSE}">${svg(I.bell, 11, 2)}${meta}</span>` : ""}</div>`;
const linkChip = (t: string) => `<span style="display:inline-flex;align-items:center;gap:3px;padding:0 7px;border-radius:7px;background:${ROSET};color:${ROSE};font-weight:500">${svg(I.link, 14, 2)}${t}</span>`;
function tableBlock(rows: string[][], selCell = "", widths = "1fr 1.2fr .6fr") {
  const head = rows[0], body = rows.slice(1);
  const cell = (t: string, j: number, hd = false, last = false) =>
    `<span style="padding:0 10px;height:36px;display:flex;align-items:center;${j === head.length - 1 ? "justify-content:flex-end;" + mono : ""};font-size:${hd ? 12 : 15}px;${hd ? "font-weight:600;color:" + MUT + ";background:#F7F3EA" : ""};${last ? "" : "border-bottom:1px solid #EFEBE2"};${selCell === t ? `background:${ROSET};box-shadow:inset 0 0 0 1.5px ${ROSE}` : ""}">${t}</span>`;
  return `<div style="border:1px solid ${LINE};border-radius:12px;corner-shape:squircle;overflow:hidden;background:${PAPER};display:grid;grid-template-columns:${widths}">${head.map((t, j) => cell(t, j, true)).join("")}${body.map((r, i) => r.map((t, j) => cell(t, j, false, i === body.length - 1)).join("")).join("")}</div>`;
}
const SCENES = [
  `<path d="M0 46 L22 28 L38 40 L58 20 L78 38 L100 26 L100 60 L0 60Z" fill="rgba(255,255,255,.26)"/><path d="M0 52 L30 38 L55 48 L80 34 L100 44 L100 60 L0 60Z" fill="rgba(255,255,255,.2)"/><circle cx="78" cy="15" r="6" fill="rgba(255,255,255,.6)"/>`,
  `<circle cx="50" cy="34" r="12" fill="rgba(255,255,255,.55)"/><rect x="0" y="34" width="100" height="26" fill="rgba(255,255,255,.18)"/><path d="M0 42 H100M0 48 H100M0 54 H100" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`,
  `<path d="M8 60 V30 a10 10 0 0 1 20 0 V60ZM36 60 V26 a10 10 0 0 1 20 0 V60ZM64 60 V30 a10 10 0 0 1 20 0 V60Z" fill="rgba(255,255,255,.26)"/><circle cx="90" cy="12" r="5" fill="rgba(255,255,255,.55)"/>`,
];
const PAL: [string, string][] = [["#E8B7A0", "#C97C5D"], ["#9EC1C9", "#4F8793"], ["#E9D3A6", "#B98B45"], ["#B7B9DC", "#6E72AE"], ["#BFD4B0", "#6E9A63"], ["#EBC0CB", "#C46F85"]];
const photo = (a: string, b: string, h2: number | string, mark = "", scene = 0, r = 14) =>
  `<div style="position:relative;height:${typeof h2 === "number" ? h2 + "px" : h2};min-height:0;border-radius:${r}px;corner-shape:squircle;overflow:hidden;background:linear-gradient(160deg,${a},${b});box-shadow:inset 0 0 0 .5px rgba(40,30,0,.12)"><svg width="100%" height="100%" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0">${SCENES[scene % 3]}</svg><div style="position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.12),rgba(0,0,0,.06))"></div>${mark}</div>`;
const ph = (i: number, h2: number | string, mark = "", r = 14) => photo(PAL[i % 6][0], PAL[i % 6][1], h2, mark, i, r);
type Layout = "Grid" | "Columns" | "Row" | "Flat";
function gallery(layout: Layout, k = 1) {
  const g = 6;
  if (layout === "Grid") return `<div style="display:grid;grid-template-columns:1.35fr 1fr;grid-template-rows:${Math.round(112 * k)}px ${Math.round(112 * k)}px;gap:${g}px">${ph(0, "100%").replace("<div style=\"position:relative;", "<div style=\"grid-row:1 / span 2;position:relative;")}${ph(1, "100%")}${ph(2, "100%")}</div>`;
  if (layout === "Columns") return `<div style="display:flex;gap:${g}px"><div style="flex:1;display:flex;flex-direction:column;gap:${g}px">${ph(0, Math.round(150 * k))}${ph(3, Math.round(84 * k))}</div><div style="flex:1;display:flex;flex-direction:column;gap:${g}px">${ph(1, Math.round(84 * k))}${ph(2, Math.round(150 * k))}</div></div>`;
  if (layout === "Row") return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:${g}px">${ph(0, Math.round(110 * k))}${ph(1, Math.round(110 * k))}${ph(2, Math.round(110 * k), `<div style="position:absolute;inset:0;display:grid;place-items:center;background:rgba(28,28,30,.42);color:#fff;font-size:20px;font-weight:600">+4</div>`)}</div>`;
  return `<div style="display:flex;flex-direction:column;gap:3px">${ph(0, Math.round(120 * k), "", 10)}${ph(1, Math.round(120 * k), "", 10)}</div>`;
}
const layoutPill = (active: Layout) => `<div style="display:flex;justify-content:center;margin-top:10px"><div style="display:inline-flex;padding:3px;border-radius:999px;background:#EFEBE2">${(["Grid", "Columns", "Row", "Flat"] as Layout[]).map((l) => `<span style="height:28px;padding:0 13px;border-radius:999px;display:inline-flex;align-items:center;font-size:13px;font-weight:600;${l === active ? "background:#FDFCF9;box-shadow:0 1px 3px rgba(40,30,0,.16);color:#1C1C1E" : "color:#6B6458"}">${l}</span>`).join("")}</div></div>`;
const stickerStar = (size = 54, rot = -12) =>
  `<span style="position:absolute;display:grid;place-items:center;width:${size}px;height:${size}px;transform:rotate(${rot}deg);color:#fff;filter:drop-shadow(0 3px 6px rgba(40,30,0,.25))"><svg width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${I.sticker}" fill="#E7A93B" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></span>`;
const embedCard = (title: string, sub: string, kind: keyof typeof T, icon: string) =>
  `<div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}"><span style="width:40px;height:40px;border-radius:12px;corner-shape:squircle;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]}">${svg(icon, 20)}</span><span style="flex:1;min-width:0"><span style="display:block;font-size:16px;line-height:20px;font-weight:600">${title}</span><span style="display:block;font-size:13px;line-height:17px;color:${MUT}">${sub}</span></span><span style="font-size:11px;font-weight:600;color:${MUT};display:inline-flex;align-items:center;gap:3px">${svg(I.embed, 12, 2)}Embedded</span></div>`;
const inkLoop = (w: number, h2: number, d: string, pos = "left:0;top:0") => `<svg width="${w}" height="${h2}" viewBox="0 0 ${w} ${h2}" style="position:absolute;${pos};pointer-events:none;overflow:visible"><path d="${d}" fill="none" stroke="${PEN}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const sp = (px: number) => `<div style="height:${px}px"></div>`;

// ───────────── phone chrome ─────────────
const circ = (bg = "rgba(253,252,249,.92)") =>
  `width:44px;height:44px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:${bg};color:${INK};box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)`;
const topBar = (right = [I.share, I.more]) =>
  `<div style="height:60px;padding:14px 16px 0;display:flex;align-items:center;justify-content:space-between"><button aria-label="Back" style="${circ()}">${svg(I.back)}</button><div style="display:flex;gap:8px">${right.map((d) => `<button style="${circ()}">${svg(d)}</button>`).join("")}</div></div>`;
const pill = (inner: string, extra = "") =>
  `<div style="position:absolute;left:16px;right:16px;bottom:24px;z-index:6;height:52px;box-sizing:border-box;padding:6px;display:flex;align-items:center;justify-content:space-between;border-radius:999px;corner-shape:squircle;background:rgba(253,252,249,.94);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 8px 24px rgba(40,30,0,.12);${extra}">${inner}</div>`;
const tbBtn = (d: string, on = false) => `<span style="width:40px;height:40px;display:grid;place-items:center;border-radius:20px;${on ? `background:${ROSET};color:${ROSE}` : "color:#24221F"}">${svg(d, 22)}</span>`;
const toolbar = (_active = "") => ORIG_TB;

function phone(title: string, body: string, bottom = "", o: { bg?: string; top?: string; fade?: boolean; pad?: string } = {}) {
  const bg = o.bg ?? PAPER;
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500&display=swap" rel="stylesheet">
<style>
body{margin:0}
</style>
</helmet>
<div style="width:393px;height:852px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:${bg};color:${INK};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:22px">
${o.top ?? topBar()}
<div style="position:absolute;left:0;right:0;top:60px;bottom:0;overflow:hidden;padding:${o.pad ?? "4px 22px 0"}">${body}</div>
${o.fade === false ? "" : `<div style="position:absolute;left:0;right:0;bottom:0;height:130px;z-index:5;pointer-events:none;background:linear-gradient(${bg}00,${bg} 70%)"></div>`}
${bottom}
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
const head = (folder: string, title: string, tags: string[], kind?: [string, string]) =>
  `<div style="padding-top:10px;display:flex;align-items:center;gap:6px;font-size:13px;line-height:18px;color:${MUT}"><svg width="14" height="14" viewBox="0 0 24 24" fill="${PINK}" stroke="none" aria-hidden="true"><path d="${I.folder}"/></svg>${folder} · ${kind ? kind[1] : "Today"}</div>${h(title)}${tags.length ? `<div style="${serif};font-size:19px;line-height:28px;color:${PINK};margin:-6px 0 8px">${tags.map((t) => "#" + t).join(" ")}</div>` : ""}`;
const meta = (folder: string, tags: string[], kind?: [keyof typeof T, string]) => "";

// ───────────── the flow of the main example note ─────────────
function lisbonFlow(w: "phone" | "wide") {
  const gal = `<div style="position:relative">${sel("Gallery · Grid", gallery("Grid", w === "wide" ? 1.25 : 1))}<span style="position:absolute;right:30px;top:-26px">${stickerStar(54, 12)}</span></div>${layoutPill("Grid")}`;
  return `${head("Trips", "Lisbon, October", ["travel", "2026"])}
${para(`Land at noon, tram 28 up to Alfama before the crowds. Dinner is booked at ${`<span style="position:relative;display:inline-block">Taberna da Rua${inkLoop(150, 40, "M6 22 C 14 2, 130 -2, 148 18 C 158 34, 30 42, 8 30 C 0 26, 4 16, 14 12", "left:-10px;top:-6px")}</span>`}; ask for the table by the window. See ${linkChip("Packing list")} before Friday.`, 4)}
${sp(14)}
${checkRow(true, "Book flights", "")}${checkRow(false, "Print hotel confirmation", "Fri")}${checkRow(false, "Change euros", "")}
${sp(18)}${gal}
${sp(16)}${tableBlock([["Day", "Where", "€"], ["Tue", "Alfama", "85"], ["Wed", "Sintra", "120"], ["Thu", "Belém", "64"]], "")}
${sp(14)}${embedCard("Flights", "Notes · Sheet · 3 rows", "sheet", I.table)}`;
}

// ───────────── phone boards ─────────────
const boards: Record<string, string> = {};

boards["PhoneNoteMixed"] = phone("Compact · Phone · One note, any blocks", lisbonFlow("phone"), toolbar(), { top: EDIT_TOP });

// insert sheet
const blockTile = (icon: string, label: string, kind: keyof typeof T) =>
  `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="width:56px;height:56px;border-radius:17px;corner-shape:squircle;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]}">${svg(icon, 26)}</span><span style="font-size:12px;line-height:15px;text-align:center">${label}</span></div>`;
boards["PhoneNoteInsert"] = phone(
  "Compact · Phone · Insert a block",
  `<div style="opacity:.4">${lisbonFlow("phone")}</div>`,
  `<div style="position:absolute;left:0;right:0;bottom:0;z-index:8;border-radius:28px 28px 0 0;corner-shape:squircle;background:${CARD};box-shadow:0 -8px 40px rgba(40,30,0,.18);padding:10px 20px 34px"><div style="width:38px;height:5px;border-radius:3px;background:#D9D2C1;margin:0 auto 14px"></div>
<div style="height:40px;border-radius:12px;background:${SOFT};display:flex;align-items:center;gap:8px;padding:0 12px;color:${MUT};font-size:16px">${svg(I.search, 18)}Search blocks</div>
<div style="margin-top:16px;font-size:13px;font-weight:600;color:${MUT}">Write</div>
<div style="margin-top:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px 8px">${[[I.doc, "Text", "note"], [I.check, "Checklist", "note"], [I.table, "Table", "sheet"], [I.fx, "Sheet", "sheet"], [I.pen, "Ink", "draw"], [I.image, "Photos", "canvas"], [I.sticker, "Sticker", "form"], [I.mic, "Voice", "date"]].map(([a, b, c]) => blockTile(a, b, c as any)).join("")}</div>
<div style="margin-top:18px;font-size:13px;font-weight:600;color:${MUT}">Connect</div>
<div style="margin-top:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px 8px">${[[I.link, "Link note", "form"], [I.embed, "Embed note", "pass"], [I.cal, "Date", "date"], [I.lock, "Secret", "pass"]].map(([a, b, c]) => blockTile(a, b, c as any)).join("")}</div>
<div style="margin-top:18px;height:48px;border-radius:14px;corner-shape:squircle;background:${ROSET};color:${ROSE};display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:16px">${svg(I.doc, 18, 2)}Start from a template</div></div>`,
  { fade: false },
);

// sheet block focused: toolbar adapts
boards["PhoneNoteSheetBlock"] = phone(
  "Compact · Phone · A sheet inside a note",
  `${head("Money", "December budget", ["home"], ["sheet", "Template · Budget"])}
${para("Rent goes out on the 1st, so the real room is what's left after Subscriptions.", 4)}
${sp(18)}${sel("Sheet · D4", `<div style="border-radius:14px;corner-shape:squircle;overflow:hidden;background:${PAPER}">
<div style="display:grid;grid-template-columns:22px 1.3fr 1fr 1fr 1fr;height:28px;align-items:center;background:#F7F3EA;font-size:11px;font-weight:600;color:${MUT};text-align:right"><span></span><span style="text-align:left;padding-left:6px">A</span><span>B</span><span>C</span><span style="padding-right:8px">D</span></div>
${[["Rent", 1450, 1450], ["Groceries", 420, 318], ["Transport", 160, 92], ["Eating out", 200, 236], ["Savings", 300, 300]].map(([n, p, s], i) => `<div style="display:grid;grid-template-columns:22px 1.3fr 1fr 1fr 1fr;height:38px;align-items:center;border-top:1px solid #EFEBE2;font-size:14px;${i === 3 ? `background:${T.sheet[0]}` : ""}"><span style="text-align:center;font-size:10px;color:#9A9384">${i + 1}</span><span style="padding-left:6px">${n}</span><span style="text-align:right;${mono}">${p}</span><span style="text-align:right;${mono};">${s}</span><span style="text-align:right;padding-right:8px;${mono};${i === 3 ? `box-shadow:inset 0 0 0 1.5px ${T.sheet[1]};height:38px;display:flex;align-items:center;justify-content:flex-end;` : ""}color:${(p as number) - (s as number) < 0 ? "#C0392B" : "#248A3D"}">${(p as number) - (s as number)}</span></div>`).join("")}</div>`)}
${sp(16)}<div style="display:flex;align-items:flex-end;gap:10px;height:76px;padding:10px 14px;border:1px solid ${LINE};border-radius:14px;corner-shape:squircle;background:${CARD}">${[60, 44, 30, 70, 26].map((x, i) => `<span style="flex:1;height:${x}px;border-radius:5px 5px 2px 2px;background:${i === 3 ? "#C0392B" : "#248A3D"}"></span>`).join("")}<span style="font-size:12px;color:${MUT};align-self:flex-start;margin-left:6px">Chart</span></div>
${sp(14)}${checkRow(false, "Pay electricity", "Mon")}${checkRow(false, "Move 300 to savings")}`,
  pill(`<span style="height:36px;padding:0 10px;border-radius:10px;display:grid;place-items:center;font-size:13px;font-weight:600;background:${T.sheet[0]};color:${T.sheet[1]};${mono}">D4</span><span style="flex:1;margin:0 8px;height:36px;border-radius:10px;background:${SOFT};display:flex;align-items:center;gap:6px;padding:0 10px;font-size:14px;color:${MUT}">${svg(I.fx, 15, 2)}<span style="${mono};color:${INK}">=B4−C4</span></span><span style="width:40px;height:40px;display:grid;place-items:center;border-radius:20px;background:${PINK};color:#fff">${svg(I.circleCheck, 22, 2)}</span>`),
);

// ink between lines
boards["PhoneNoteInk"] = phone(
  "Compact · Phone · Pen inside the note",
  `${head("Home", "Kitchen idea", ["plans"])}
<div style="position:relative">${para("Move the sink under the window and keep the island, or swap them.", 4)}
<div style="position:relative;height:96px">${inkLoop(300, 96, "M6 70 C 20 20, 40 20, 52 60 C 62 90, 74 30, 90 34 C 106 40, 100 80, 124 62 C 140 50, 150 26, 168 40 C 180 50, 186 74, 206 52 C 218 40, 232 36, 246 48 M250 20 L 292 36 M 292 36 L 278 24 M 292 36 L 276 44")}<span style="position:absolute;right:8px;top:2px;font-size:11px;font-weight:600;color:${PEN};padding:2px 8px;border-radius:9px;background:#E9EDF8">Pinned to paragraph</span></div>
${para("Measure the wall first. Ask Dan about the pipe.")}
<div style="position:relative;margin-top:14px">${photo("#D9CDB6", "#A89677", 150)}${inkLoop(120, 60, "M20 40 C 20 8, 100 6, 104 36 C 108 62, 28 66, 20 40", "left:90px;top:40px")}<span style="position:absolute;right:24px;bottom:-14px">${stickerStar(48, 10)}</span></div></div>`,
  `<div style="position:absolute;left:16px;right:16px;bottom:24px;z-index:6;border-radius:26px;corner-shape:squircle;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 8px 24px rgba(40,30,0,.12);padding:8px 10px 10px"><div style="display:flex;align-items:center;justify-content:space-between"><div style="display:flex;gap:4px">${["#1C1C1E", PEN, ROSE, "#248A3D"].map((c, i) => `<span style="width:30px;height:30px;border-radius:15px;display:grid;place-items:center;${i === 1 ? `box-shadow:0 0 0 2px ${c}` : ""}"><span style="width:18px;height:18px;border-radius:9px;background:${c}"></span></span>`).join("")}</div><div style="display:flex;gap:2px;color:#24221F"><span style="width:38px;height:38px;display:grid;place-items:center;border-radius:19px;background:${ROSET};color:${ROSE}">${svg(I.pen, 20)}</span><span style="width:38px;height:38px;display:grid;place-items:center">${svg(I.eraser, 20)}</span><span style="width:38px;height:38px;display:grid;place-items:center">${svg(I.lasso, 20)}</span><span style="width:38px;height:38px;display:grid;place-items:center;border-radius:19px;background:${PINK};color:#fff">${svg(I.check, 20, 2.2)}</span></div></div><div style="display:flex;align-items:center;gap:10px;margin-top:6px;padding:0 4px"><span style="font-size:12px;color:${MUT}">Width</span><span style="flex:1;height:4px;border-radius:2px;background:#E3DCCB;position:relative"><span style="position:absolute;left:34%;top:-6px;width:16px;height:16px;border-radius:8px;background:#fff;box-shadow:0 1px 4px rgba(40,30,0,.3)"></span></span><span style="font-size:12px;color:${MUT}">Strokes stay with the text</span></div></div>`,
);

// pass: secret blocks
const secret = (label: string, val: string, shown = false) =>
  `<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}"><span style="flex:1"><span style="display:block;font-size:12px;font-weight:600;color:${MUT}">${label}</span><span style="display:block;margin-top:2px;${mono};font-size:18px;letter-spacing:${shown ? ".5px" : "3px"}">${shown ? val : "••••••••"}</span></span><span style="color:${T.pass[1]}">${svg(shown ? I.eye : I.lock, 20)}</span></div>`;
boards["PhoneNotePass"] = phone(
  "Compact · Phone · Secret blocks (Pass template)",
  `${head("Documents", "Passport", ["travel"], ["pass", "Pass"])}
<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;background:${T.pass[0]};color:${T.pass[1]};font-size:13px;line-height:17px;font-weight:500">${svg(I.lock, 16, 2)}Sensitive. Hidden from search and can never be published.</div>
${sp(14)}<div style="display:flex;flex-direction:column;gap:10px">${secret("Number", "X4821 9937", true)}${secret("Issued by", "")}${secret("PIN", "")}</div>
${sp(14)}${para("Expires in 2031. Renew in the spring, the office needs an appointment.")}
${sp(12)}${checkRow(false, "Book renewal appointment", "Mar")}${sp(6)}${photo("#C8D4E6", "#7F97BF", 110)}`,
  toolbar("lock"),
);

// date template
boards["PhoneNoteDate"] = phone(
  "Compact · Phone · Date and reminders (Date template)",
  `${head("People", "Imara's birthday", ["family"], ["date", "Date"])}
<div style="display:flex;align-items:center;gap:14px;padding:16px;border-radius:20px;corner-shape:squircle;background:${T.date[0]}"><span style="width:62px;height:66px;border-radius:14px;corner-shape:squircle;background:${PAPER};display:flex;flex-direction:column;align-items:center;justify-content:center;color:${T.date[1]}"><span style="font-size:11px;font-weight:700;letter-spacing:.4px">DEC</span><span style="font-size:28px;line-height:30px;font-weight:700">16</span></span><span style="flex:1"><span style="display:block;font-size:20px;line-height:24px;font-weight:600">Turns 34</span><span style="display:block;font-size:14px;color:${T.date[1]};margin-top:2px">In 12 days · repeats every year</span></span></div>
${sp(12)}<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}">${svg(I.bell, 18, 2)}<span style="flex:1;font-size:16px">Remind me</span><span style="font-size:15px;color:${MUT}">1 day before</span><span style="width:46px;height:28px;border-radius:14px;background:${PINK};position:relative"><span style="position:absolute;right:3px;top:3px;width:22px;height:22px;border-radius:11px;background:#fff"></span></span></div>
${sp(16)}${para("Gift ideas. She mentioned the ceramics class twice.")}
${sp(10)}${checkRow(true, "Order the book")}${checkRow(false, "Wrap and write a card")}${checkRow(false, "Book dinner", "Sat")}
${sp(10)}${embedCard("Dinner places", "Notes · Table · 6 rows", "sheet", I.table)}`,
  toolbar("check"),
);

// form template
boards["PhoneNoteForm"] = phone(
  "Compact · Phone · Fields and lines (Form template)",
  `${head("Receipts", "Hardware store", ["home"], ["form", "Form · Receipt"])}
<div style="border:1px solid ${LINE};border-radius:16px;corner-shape:squircle;background:${CARD};overflow:hidden">${[["Vendor", "Brico Depot"], ["Date", "Oct 14"], ["Category", "Home repair"], ["Paid with", "Visa 4821"]].map(([a, b], i) => `<div style="display:flex;justify-content:space-between;align-items:center;height:44px;padding:0 14px;${i ? "border-top:1px solid #EFEBE2;" : ""}font-size:16px"><span style="color:${MUT}">${a}</span><span style="font-weight:500">${b}</span></div>`).join("")}</div>
${sp(14)}<div style="font-size:13px;font-weight:600;color:${MUT};margin-bottom:6px">Lines</div>
${tableBlock([["Item", "Qty", "Price"], ["Wall plugs", "2", "8.40"], ["Paint roller", "1", "12.90"], ["Silicone", "3", "17.70"]], "", "1.6fr .5fr .8fr")}
<div style="display:flex;justify-content:space-between;padding:12px 14px;font-weight:700;font-size:17px"><span>Total</span><span style="${mono}">39.00</span></div>
${sp(6)}${photo("#EAD9B5", "#C4A15A", 100)}`,
  toolbar("table"),
);

// templates picker
const tplTile = (icon: string, label: string, sub: string, kind: keyof typeof T) =>
  `<div style="padding:12px;border-radius:18px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}"><span style="width:40px;height:40px;border-radius:12px;corner-shape:squircle;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]}">${svg(icon, 20)}</span><div style="margin-top:10px;font-size:16px;line-height:20px;font-weight:600">${label}</div><div style="font-size:13px;line-height:17px;color:${MUT}">${sub}</div></div>`;
boards["PhoneNoteTemplates"] = phone(
  "Compact · Phone · Start from a template",
  `<div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">New note</div><div style="font-size:15px;color:${MUT};margin-top:2px">Every template opens in the same editor</div>
<div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px">${[[I.doc, "Blank", "Just write", "note"], [I.fx, "Sheet", "Rows, formulas, chart", "sheet"], [I.chart, "Budget", "Sheet with starter columns", "sheet"], [I.lock, "Pass", "Secret fields", "pass"], [I.cal, "Date", "Countdown and reminder", "date"], [I.list, "Form", "Fields and lines", "form"], [I.board, "Canvas", "Free placement", "canvas"], [I.pen, "Drawing", "Pen first", "draw"]].map(([a, b, c, d]) => tplTile(a, b, c, d as any)).join("")}</div>
<div style="margin-top:18px;font-size:13px;font-weight:600;color:${MUT}">Your templates</div>
<div style="margin-top:8px;display:flex;flex-direction:column;gap:8px">${[["Weekly review", "Checklist, table"], ["Trip plan", "Table, photos, packing list"]].map(([a, b]) => `<div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}"><span style="width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:${SOFT};color:${MUT}">${svg(I.doc, 18)}</span><span style="flex:1"><span style="display:block;font-weight:600;font-size:16px">${a}</span><span style="display:block;font-size:13px;color:${MUT}">${b}</span></span>${svg(I.chev, 16, 2)}</div>`).join("")}</div>`,
  "",
  { top: topBar([I.search]) },
);

// links and backlinks
boards["PhoneNoteLinks"] = phone(
  "Compact · Phone · Links, mentions and backlinks",
  `${head("Trips", "Packing list", ["travel"])}
${para(`Everything for ${linkChip("Lisbon, October")} fits in the small bag. Ask about ${"<span style='color:" + ROSE + "'>[[Lis</span>"}`, 4)}
<div style="margin:6px 0 0 16px;width:280px;border-radius:16px;corner-shape:squircle;background:${CARD};box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 10px 30px rgba(40,30,0,.16);overflow:hidden">${[["Lisbon, October", "Trips", I.doc, "note"], ["Lisbon hotels", "Notes", I.table, "sheet"], ["List of chargers", "Home", I.check, "note"]].map(([a, b, c, d], i) => `<div style="display:flex;align-items:center;gap:10px;padding:9px 12px;${i === 0 ? `background:${ROSET}` : ""}"><span style="width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:${T[d as keyof typeof T][0]};color:${T[d as keyof typeof T][1]}">${svg(c, 16)}</span><span style="flex:1"><span style="display:block;font-size:15px;font-weight:600">${a}</span><span style="display:block;font-size:12px;color:${MUT}">${b}</span></span></div>`).join("")}<div style="padding:8px 12px;border-top:1px solid #EFEBE2;font-size:13px;color:${ROSE};font-weight:600">Create "Lis" as a new note</div></div>
${sp(20)}${checkRow(true, "Passport")}${checkRow(false, "Power adapter")}${checkRow(false, "Rain jacket")}
${sp(20)}<div style="font-size:13px;font-weight:600;color:${MUT};display:flex;align-items:center;gap:6px">${svg(I.link, 14, 2)}Linked from 3 notes</div>
<div style="margin-top:8px;display:flex;flex-direction:column;gap:8px">${[["Lisbon, October", "…see Packing list before Friday"], ["Weekend bag", "…same list, minus the jacket"], ["Travel checklist", "…start from Packing list"]].map(([a, b]) => `<div style="padding:10px 12px;border-radius:14px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}"><div style="font-size:15px;font-weight:600">${a}</div><div style="font-size:13px;color:${MUT};${serif};font-style:italic">${b}</div></div>`).join("")}</div>`,
  "",
  { top: topBar([I.hist, I.more]) },
);

// graph
function graph(w: number, h2: number, scale = 1) {
  const nodes: [number, number, number, string, string][] = [
    [0.5, 0.45, 20, "Lisbon, October", ROSE], [0.24, 0.25, 12, "Packing list", T.note[1]], [0.76, 0.22, 12, "Flights", T.sheet[1]], [0.78, 0.62, 11, "Hotel", T.sheet[1]],
    [0.22, 0.66, 11, "Travel checklist", T.note[1]], [0.5, 0.82, 10, "Passport", T.pass[1]], [0.5, 0.14, 9, "Dinner places", T.sheet[1]], [0.1, 0.46, 8, "Weekend bag", T.note[1]], [0.9, 0.42, 8, "Budget", T.sheet[1]],
  ];
  const edges = [[0, 1], [0, 2], [0, 3], [0, 5], [0, 6], [1, 4], [1, 7], [4, 7], [2, 8], [3, 8], [4, 5]];
  return `<svg width="${w}" height="${h2}" viewBox="0 0 ${w} ${h2}" style="display:block">${edges.map(([a, b]) => `<line x1="${nodes[a][0] * w}" y1="${nodes[a][1] * h2}" x2="${nodes[b][0] * w}" y2="${nodes[b][1] * h2}" stroke="#D9D2C1" stroke-width="1.5"/>`).join("")}${nodes.map(([x, y, r, l, c]) => `<circle cx="${x * w}" cy="${y * h2}" r="${r * scale}" fill="${c}" opacity=".9"/><text x="${x * w}" y="${y * h2 + r * scale + 15}" text-anchor="middle" font-size="${12 * scale}" fill="#24221F" font-family="-apple-system,Inter,sans-serif" font-weight="500">${l}</text>`).join("")}</svg>`;
}
boards["PhoneGraph"] = phone(
  "Compact · Phone · Graph view",
  `<div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">Graph</div><div style="font-size:15px;color:${MUT};margin-top:2px">9 notes · 11 links</div>
<div style="display:flex;gap:8px;margin-top:12px">${["All", "Tags", "Folder: Trips"].map((t, i) => `<span style="height:32px;padding:0 14px;border-radius:16px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;${i === 0 ? `background:${ROSET};color:${ROSE}` : `background:${SOFT};color:${MUT}`}">${t}</span>`).join("")}</div>
<div style="margin:14px -22px 0;height:520px;background:${CARD};border-top:1px solid ${LINE};border-bottom:1px solid ${LINE}">${graph(393, 520)}</div>`,
  "",
  { top: topBar([I.search]), fade: false },
);

// databases
const statusChip = (s: string) => {
  const m: Record<string, [string, string]> = { "To read": [SOFT, MUT], Reading: ["#FBE9E1", "#C4572F"], Done: ["#E6F1E8", "#248A3D"] };
  return `<span style="height:22px;padding:0 9px;border-radius:11px;display:inline-flex;align-items:center;font-size:12px;font-weight:600;background:${m[s][0]};color:${m[s][1]}">${s}</span>`;
};
const books: [string, string, string, string][] = [["The Salt Road", "Reading", "4.5", "Dec 20"], ["Small Gods", "Done", "5", "Nov 3"], ["Piranesi", "To read", "–", "–"], ["Dune", "Done", "4", "Oct 11"], ["Hyperion", "To read", "–", "–"]];
function dbTop(active: string) {
  return `<div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px;display:flex;align-items:center;gap:10px">Reading list<span style="font-size:12px;font-weight:600;padding:3px 9px;border-radius:10px;background:${SOFT};color:${MUT};letter-spacing:0">Database</span></div><div style="font-size:15px;color:${MUT};margin-top:2px">5 notes · 3 properties</div>
<div style="display:flex;gap:4px;margin-top:12px;border-bottom:1px solid ${LINE}">${[["Table", I.table], ["Board", I.board], ["Calendar", I.cal], ["Gallery", I.grid]].map(([t, d]) => `<span style="height:36px;padding:0 10px;display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;${t === active ? `color:${ROSE};box-shadow:inset 0 -2px 0 ${PINK}` : `color:${MUT}`}">${svg(d, 15, 2)}${t}</span>`).join("")}</div>`;
}
boards["PhoneDbTable"] = phone(
  "Compact · Phone · Folder as a database · Table",
  `${dbTop("Table")}<div style="margin-top:8px"><div style="display:grid;grid-template-columns:1.5fr .9fr .5fr;height:30px;align-items:center;font-size:12px;font-weight:600;color:${MUT}"><span>Name</span><span>Status</span><span style="text-align:right">Rating</span></div>${books.map(([a, s, r]) => `<div style="display:grid;grid-template-columns:1.5fr .9fr .5fr;min-height:50px;align-items:center;border-top:1px solid #EFEBE2"><span style="${serif};font-size:17px;font-weight:500;padding-right:6px">${a}</span><span>${statusChip(s)}</span><span style="text-align:right;${mono};font-size:15px">${r}</span></div>`).join("")}</div>
<div style="margin-top:6px;height:44px;display:flex;align-items:center;gap:8px;color:${MUT};font-size:15px;border-top:1px solid #EFEBE2">${svg(I.plus, 16, 2)}New note</div>`,
  `${pill(`<span style="display:inline-flex;align-items:center;gap:6px;padding:0 12px;font-size:14px;font-weight:600">${svg(I.list, 16, 2)}Filter</span><span style="display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600">${svg(I.list, 16, 2)}Sort</span><span style="display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600">${svg(I.db, 16, 2)}Properties</span><span style="width:40px;height:40px;display:grid;place-items:center;border-radius:20px;background:${PINK};color:#fff">${svg(I.plus, 22, 2.2)}</span>`)}`,
  { top: topBar([I.search, I.more]) },
);
boards["PhoneDbBoard"] = phone(
  "Compact · Phone · Folder as a database · Board",
  `${dbTop("Board")}<div style="margin:14px -22px 0;padding:0 22px;display:flex;gap:12px;overflow:hidden">${["To read", "Reading", "Done"].map((col) => `<div style="width:230px;flex-shrink:0"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">${statusChip(col)}<span style="font-size:13px;color:${MUT}">${books.filter((b) => b[1] === col).length}</span></div><div style="display:flex;flex-direction:column;gap:8px">${books.filter((b) => b[1] === col).map(([a, , r, d]) => `<div style="padding:12px;border-radius:14px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE};box-shadow:0 1px 2px rgba(40,30,0,.04)"><div style="${serif};font-size:18px;line-height:23px;font-weight:500">${a}</div><div style="margin-top:6px;display:flex;gap:8px;font-size:13px;color:${MUT}"><span>${r !== "–" ? "★ " + r : "No rating"}</span>${d !== "–" ? `<span>${d}</span>` : ""}</div></div>`).join("")}</div></div>`).join("")}</div>`,
  "",
  { top: topBar([I.search, I.more]) },
);

// capture
boards["PhoneCapture"] = phone(
  "Compact · Phone · Capture and Inbox",
  `<div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">Inbox</div><div style="font-size:15px;color:${MUT};margin-top:2px">4 captured · nothing filed yet</div>
<div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">${[[I.clip, "How tram 28 works", "Clipped from a web page · 2 min ago", "form"], [I.scan, "Hotel confirmation", "Scanned · 3 pages · searchable", "pass"], [I.mic, "Voice note, 0:42", "Transcript ready", "date"], [I.doc, "Ask Dan about the pipe", "Quick note · yesterday", "note"]].map(([a, b, c, d]) => `<div style="display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:16px;corner-shape:squircle;background:${CARD};border:1px solid ${LINE}"><span style="width:40px;height:40px;border-radius:12px;corner-shape:squircle;display:grid;place-items:center;background:${T[d as keyof typeof T][0]};color:${T[d as keyof typeof T][1]}">${svg(a, 20)}</span><span style="flex:1;min-width:0"><span style="display:block;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${b}</span><span style="display:block;font-size:13px;color:${MUT}">${c}</span></span>${svg(I.chev, 16, 2)}</div>`).join("")}</div>`,
  `<div style="position:absolute;left:0;right:0;bottom:0;z-index:8;border-radius:28px 28px 0 0;corner-shape:squircle;background:${CARD};box-shadow:0 -8px 40px rgba(40,30,0,.18);padding:10px 20px 34px"><div style="width:38px;height:5px;border-radius:3px;background:#D9D2C1;margin:0 auto 14px"></div><div style="font-size:13px;font-weight:600;color:${MUT}">Capture to Inbox</div><div style="margin-top:12px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[[I.doc, "Quick note", "note"], [I.scan, "Scan", "pass"], [I.mic, "Voice", "date"], [I.image, "Photo", "canvas"]].map(([a, b, c]) => blockTile(a, b, c as any)).join("")}</div></div>`,
  { top: topBar([I.search, I.more]), fade: false },
);

// ───────────── wide surfaces (reuse the source board's chrome, swap <main>) ─────────────
type Cfg = { src: string; out: string; surface: string; portrait?: boolean };
const CFGS: Cfg[] = [
  { src: "Tablet", out: "Tablet", surface: "Medium · iPad landscape" },
  { src: "Main", out: "Desktop", surface: "Large · Desktop app" },
  { src: "Android", out: "Android", surface: "Medium · Android tablet" },
  { src: "Portrait", out: "Portrait", surface: "Medium · iPad portrait", portrait: true },
];
const mainOpen = (c: Cfg) =>
  `<!-- One quiet sheet of paper: no inner dividers -->\n<main style="position:relative;isolation:isolate;contain:paint;flex:1;min-width:0;margin:${c.portrait ? "12px" : "12px 12px 12px 0"};display:flex;flex-direction:column;overflow:hidden;border-radius:12px;corner-shape:squircle;border:1px solid ${LINE};background:${PAPER}">`;
const wHeader = (title: string, sub: string, icons: string[], cta = "Share") =>
  `<header style="position:relative;z-index:2;flex-shrink:0;height:52px;box-sizing:border-box;padding:0 16px;display:flex;align-items:center;justify-content:space-between;background:rgba(255,253,248,.88);backdrop-filter:blur(14px)"><div style="display:flex;align-items:center;gap:8px"><h1 style="margin:0;font-size:15px;line-height:20px;font-weight:600">${title}</h1></div><div style="display:flex;align-items:center;gap:4px;color:#6B6458"><span style="height:28px;display:flex;align-items:center;gap:6px;padding:0 10px;border-radius:12px;background:#F3EFE6;color:#6B6458;font-size:13px"><svg width="14" height="14" viewBox="0 0 24 24" fill="${PINK}" stroke="${PINK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I.folder}"/></svg>${sub.split(" · ")[0]}</span>${icons.map((d) => `<button style="width:32px;height:32px;border:0;border-radius:999px;background:#F3EFE6;color:#6B6458;display:grid;place-items:center">${svg(d, 18)}</button>`).join("")}<button style="height:30px;margin-left:8px;padding:0 14px;border:0;border-radius:999px;background:#FBEFF0;color:#9E3B4F;font-family:inherit;font-size:14px;font-weight:600">${cta}</button></div></header>`;
const fmtBar = `<div role="toolbar" aria-label="Writing tools" style="position:absolute;left:0;right:0;bottom:20px;margin:0 auto;width:fit-content;z-index:5;display:flex;align-items:center;gap:4px;padding:6px;border-radius:24px;background:#fff;color:#1C1C1E;box-shadow:0 8px 28px rgba(40,30,0,.16)"><span style="width:44px;height:40px;display:grid;place-items:center;border-radius:999px;background:#FBEFF0;color:#9E3B4F;font-size:16px;font-weight:600">Aa</span>${[I.check, I.table, I.link, I.image, I.mic, I.pen, I.sticker, I.embed].map((d) => `<span style="width:40px;height:40px;display:grid;place-items:center">${svg(d, 20)}</span>`).join("")}</div>`;
const pop = (inner: string, w = 268, top = 60) => `<div style="position:absolute;right:16px;top:${top}px;width:${w}px;box-sizing:border-box;padding:6px;border-radius:24px;corner-shape:squircle;z-index:4;background:rgba(255,255,255,.88);backdrop-filter:blur(24px) saturate(1.4);box-shadow:0 16px 48px rgba(40,30,0,.2),0 0 0 .5px rgba(40,30,0,.08)">${inner}</div>`;
const popSec = (title: string, inner: string, first = false) => `<div style="${first ? "" : "border-top:1px solid rgba(40,30,0,.08);"}padding:12px 12px 12px"><div style="font-size:12px;line-height:16px;font-weight:700;letter-spacing:.3px;color:${MUT};margin-bottom:8px">${title}</div>${inner}</div>`;
const wideFlow = () => { BFS = 20; BLH = 32; TFS = 34; TLH = 41; const out = lisbonFlow("wide"); BFS = 19; BLH = 30; TFS = 30; TLH = 36; return out; };
const seg = (items: string[], on: string) => `<div style="display:flex;padding:3px;border-radius:999px;background:#EFEBE2">${items.map((l) => `<span style="flex:1;height:28px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:600;${l === on ? "background:#FDFCF9;box-shadow:0 1px 3px rgba(40,30,0,.16);color:#1C1C1E" : `color:${MUT}`}">${l}</span>`).join("")}</div>`;
const linkRow = (a: string, b: string, ic: string, k: keyof typeof T) => `<div style="display:flex;align-items:center;gap:10px;padding:5px 0"><span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:${T[k][0]};color:${T[k][1]}">${svg(ic, 15)}</span><span style="flex:1;min-width:0"><span style="display:block;font-size:14px;line-height:18px;font-weight:600">${a}</span><span style="display:block;font-size:12.5px;line-height:16px;color:${MUT};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${b}</span></span></div>`;
const MAIN_SIZE: Record<string, [number, number]> = { Tablet: [858, 758], Desktop: [1128, 824], Android: [966, 724], Portrait: [808, 1118] };

function wideMixed(c: Cfg) {
  const side = c.portrait ? "" : pop(
    popSec("Gallery", `${seg(["Grid", "Columns", "Row", "Flat"], "Grid")}<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:14px"><span style="color:${MUT}">Spacing</span><span style="font-weight:600">Cosy</span></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:14px"><span style="color:${MUT}">Corners</span><span style="font-weight:600">Rounded</span></div>`, true) +
    popSec("Tags", `<div style="${serif};font-size:17px;color:${PINK}">#travel #2026</div>`) +
    popSec("Linked from 3 notes", linkRow("Packing list", "…see before Friday", I.check, "note") + linkRow("Weekend bag", "…same list, minus the jacket", I.doc, "note") + linkRow("Travel checklist", "…start from Packing list", I.check, "note")),
  );
  return `${mainOpen(c)}${wHeader("Lisbon, October", "Trips · Edited today", [I.clip, I.hist])}
<div style="flex:1;min-height:0;overflow:hidden;padding-right:${c.portrait ? 0 : 292}px"><div style="max-width:600px;margin:0 auto;padding:44px 24px 0">${wideFlow()}</div></div>${side}${fmtBar}</main>`;
}
function wideDb(c: Cfg) {
  const authors: Record<string, string> = { "The Salt Road": "Imara Teru", "Small Gods": "Terry Pratchett", Piranesi: "Susanna Clarke", Dune: "Frank Herbert", Hyperion: "Dan Simmons" };
  const stars = (r: string) => (r === "–" ? `<span style="color:#9A9384">Not rated</span>` : `<span style="color:#E7A93B;letter-spacing:1px">${"★".repeat(Math.floor(+r))}${+r % 1 ? "½" : ""}</span>`);
  const cols = c.portrait ? "2.4fr 1.4fr 1fr 1fr" : "2.4fr 1.5fr 1fr 1fr 1fr";
  const cell = (inner: string, right = false) => `<span style="min-width:0;display:flex;align-items:center;${right ? "justify-content:flex-end;" : ""}">${inner}</span>`;
  const rowH = (a: string, st: string, r: string, d: string, i: number) => `<div style="display:grid;grid-template-columns:${cols};align-items:center;gap:12px;padding:9px 20px;border-top:1px solid #EFEBE2"><span style="display:flex;align-items:center;gap:12px;min-width:0"><span style="width:34px;height:46px;flex-shrink:0;border-radius:5px 8px 8px 5px;background:linear-gradient(160deg,${PAL[(books.findIndex((b) => b[0] === a) + 3) % 6][0]},${PAL[(books.findIndex((b) => b[0] === a) + 3) % 6][1]});box-shadow:inset 3px 0 0 rgba(255,255,255,.3),0 3px 8px rgba(40,30,0,.18)"></span><span style="font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a}</span></span>${cell(`<span style="font-size:15px;color:${MUT}">${authors[a]}</span>`)}${cell(statusChip(st))}${cell(`<span style="font-size:15px">${stars(r)}</span>`)}${c.portrait ? "" : cell(`<span style="font-size:15px;color:${MUT}">${d === "–" ? "–" : d}</span>`)}</div>`;
  const grp = (st: string) => `<div style="display:flex;align-items:center;gap:8px;padding:14px 20px 8px;background:#FBF8F1;border-top:1px solid #EFEBE2">${statusChip(st)}<span style="font-size:13px;color:${MUT}">${books.filter((b) => b[1] === st).length}</span></div>${books.filter((b) => b[1] === st).map(([a, s, r, d], i) => rowH(a, s, r, d, i)).join("")}`;
  const pillBtn = (d: string, t: string) => `<span style="height:32px;padding:0 13px;border-radius:16px;display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;background:#F3EFE6;color:#1C1C1E">${svg(d, 15, 2)}${t}</span>`;
  return `${mainOpen(c)}${wHeader("Reading list", "Library · Database", [I.search, I.list], "New")}
<div style="flex:1;min-height:0;overflow:hidden;padding:8px 28px 0"><div style="display:flex;align-items:flex-end;justify-content:space-between"><div><div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">Reading list</div><div style="font-size:15px;color:${MUT};margin-top:2px">5 notes · grouped by Status</div></div><div style="display:flex;gap:8px;padding-bottom:4px">${pillBtn(I.list, "Filter")}${pillBtn(I.list, "Sort")}${pillBtn(I.db, "Properties")}</div></div>
<div style="display:flex;gap:8px;margin-top:14px;border-bottom:1px solid ${LINE}">${[["Table", I.table], ["Board", I.board], ["Calendar", I.cal], ["Gallery", I.grid]].map(([t, d]) => `<span style="padding:0 2px 10px;margin-right:10px;display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:600;${t === "Table" ? `color:#1C1C1E;box-shadow:inset 0 -2px 0 ${PINK}` : `color:${MUT}`}">${svg(d, 16, 2)}${t}</span>`).join("")}</div>
<div style="margin-top:16px;max-width:520px"><div style="display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px"><span style="flex:2;background:#D9D2C1;border-radius:4px 0 0 4px"></span><span style="flex:1;background:#E58B63"></span><span style="flex:2;background:#4FA466;border-radius:0 4px 4px 0"></span></div><div style="display:flex;justify-content:space-between;margin-top:6px;font-size:13px;color:${MUT}"><span>2 to read</span><span>1 reading</span><span>2 done</span></div></div>
<div style="margin-top:18px;border-radius:22px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid ${LINE}"><div style="display:grid;grid-template-columns:${cols};gap:12px;padding:0 20px;height:38px;align-items:center;font-size:12px;font-weight:700;letter-spacing:.3px;color:${MUT}"><span>Name</span><span>Author</span><span>Status</span><span>Rating</span>${c.portrait ? "" : "<span>Finished</span>"}</div>${grp("Reading")}${grp("To read")}${grp("Done")}</div></div></main>`;
}
function wideGraph(c: Cfg) {
  const [gw, gh] = MAIN_SIZE[c.out];
  const frost = `background:rgba(253,252,249,.82);backdrop-filter:blur(14px);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 6px 18px rgba(40,30,0,.1)`;
  const chipsF = `<div style="position:absolute;left:20px;top:16px;z-index:3;display:flex;gap:8px">${["All", "Tags", "Folder", "Depth 2"].map((t, i) => `<span style="height:34px;padding:0 16px;border-radius:17px;display:inline-flex;align-items:center;font-size:15px;font-weight:600;${i === 0 ? "background:#1C1C1E;color:#fff" : frost}">${t}</span>`).join("")}</div>`;
  const zoom = `<div style="position:absolute;right:20px;bottom:20px;z-index:3;display:flex;flex-direction:column;border-radius:20px;overflow:hidden;${frost}">${[I.plus, "M5 12h14", "M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"].map((d, i) => `<span style="width:40px;height:40px;display:grid;place-items:center;${i ? "border-top:1px solid rgba(40,30,0,.08)" : ""}">${svg(d, 18, 2)}</span>`).join("")}</div>`;
  const card = c.portrait ? "" : pop(`<div style="padding:12px"><div style="display:flex;align-items:center;gap:12px"><span style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.doc, 22)}</span><span><span style="display:block;font-size:17px;font-weight:700">Lisbon, October</span><span style="display:block;font-size:13px;color:${MUT}">5 links · edited today</span></span></div><div style="${serif};font-size:16px;line-height:24px;color:#4A453C;margin-top:12px">Land at noon, tram 28 up to Alfama before the crowds. Dinner is booked at Taberna da Rua…</div><div style="${serif};font-size:16px;color:${PINK};margin-top:8px">#travel #2026</div><div style="margin-top:12px;display:flex;gap:8px"><span style="flex:1;height:36px;border-radius:18px;display:grid;place-items:center;font-size:15px;font-weight:600;background:#FBEFF0;color:#9E3B4F">Open</span><span style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#F3EFE6">${svg(I.more, 18, 3)}</span></div></div>`, 300, 68);
  return `${mainOpen(c)}${wHeader("Graph", "Everything · 9 notes", [I.search, I.tag])}<div style="position:relative;flex:1;min-height:0;overflow:hidden;background:${CARD};display:grid;place-items:center;padding-right:${c.portrait ? 0 : 330}px;box-sizing:border-box">${chipsF}${graph2(c.portrait ? gw : gw - 330, gh, c.portrait ? 1.35 : 1.15)}${zoom}${card}</div></main>`;
}
function swapMain(src: string, file: string, title: string, main: string) {
  const base = readFileSync(`${DIR}/${src}.dc.html`, "utf8");
  const m0 = base.indexOf("<!-- One quiet sheet of paper");
  const m1 = base.indexOf("</main>") + "</main>".length;
  if (m0 < 0 || m1 < m0) throw new Error(`main pane not found in ${src}`);
  let s = (base.slice(0, m0) + main + base.slice(m1)).replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  s = s.replace(/<button aria-label="New note" style="position: absolute[^\n]*<\/button>\n?/, "");
  const mi = s.indexOf("<!-- Row menu");
  if (mi >= 0) s = s.slice(0, mi) + "</div>\n" + s.slice(s.indexOf("</x-dc>"));
  writeFileSync(`${DIR}/${file}`, s);
}

// ───────────── identity pass: rebuild the sheets and browse boards in the existing grammar ─────────────
const sheetOpen = (title: string, inner: string) =>
  `<div style="position:absolute;left:8px;right:8px;bottom:8px;z-index:7;box-sizing:border-box;padding:16px 16px 22px;border-radius:34px;corner-shape:squircle;background:${BEIGE};box-shadow:0 0 0 .5px rgba(40,30,0,.16),0 20px 60px rgba(40,30,0,.22)"><div style="height:44px;display:flex;align-items:center;justify-content:space-between"><span style="padding-left:4px;font-size:22px;font-weight:700;letter-spacing:-.2px">${title}</span><button aria-label="Close" style="width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;background:#FDFCF9;color:#1C1C1E;box-shadow:0 0 0 1px #E3DCCB inset,0 2px 8px rgba(40,30,0,.06)">${svg("M6 6l12 12M18 6L6 18")}</button></div>${inner}</div>`;
const tile = (icon: string, label: string, sub: string, kind: keyof typeof T) =>
  `<div style="min-width:0;padding:12px 2px 11px;border-radius:999px;display:flex;flex-direction:column;align-items:center;gap:5px;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset"><span style="width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]}">${svg(icon, 21)}</span><span style="font-size:13px;font-weight:600;line-height:16px">${label}</span><span style="font-size:10.5px;line-height:13px;color:${MUT};margin-top:-3px;white-space:nowrap">${sub}</span></div>`;
const sectionLabel = (t: string) => `<div style="margin-top:14px;font-size:13px;line-height:18px;font-weight:600;letter-spacing:.2px;color:${MUT}">${t}</div>`;
boards["PhoneNoteInsert"] = phone("Compact · Phone · Insert a block", `<div style="opacity:.45">${lisbonFlow("phone")}</div>`, sheetOpen("Insert", `${sectionLabel("Write")}<div style="margin-top:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[[I.doc, "Text", "Paragraph", "note"], [I.check, "Checklist", "Tasks", "note"], [I.table, "Table", "Rows", "sheet"], [I.fx, "Sheet", "Formulas", "sheet"], [I.pen, "Ink", "Pen", "draw"], [I.image, "Photos", "Anywhere", "canvas"], [I.sticker, "Sticker", "Place it", "form"], [I.mic, "Voice", "Record", "date"]].map(([a, b, c, d]) => tile(a, b, c, d as any)).join("")}</div>${sectionLabel("Connect")}<div style="margin-top:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[[I.link, "Link", "A note", "form"], [I.embed, "Embed", "A note", "pass"], [I.cal, "Date", "Remind", "date"], [I.lock, "Secret", "Hidden", "pass"]].map(([a, b, c, d]) => tile(a, b, c, d as any)).join("")}</div>`), { top: EDIT_TOP, fade: false });
const tplCard = (icon: string, label: string, sub: string, kind: keyof typeof T, on = false) =>
  `<div style="padding:16px 10px 14px;border-radius:26px;corner-shape:squircle;background:#FDFCF9;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;box-shadow:${on ? `0 0 0 2px ${PINK},0 4px 14px rgba(209,105,136,.18)` : "0 0 0 1px #E3DCCB inset"}"><span style="width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]};margin-bottom:6px">${svg(icon, 24)}</span><span style="font-size:16px;line-height:20px;font-weight:600">${label}</span><span style="font-size:12.5px;line-height:16px;color:${MUT}">${sub}</span></div>`;
boards["PhoneNoteTemplates"] = phone("Compact · Phone · Start from a template", `<div style="padding:4px 20px 0"><div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">New note</div><div style="font-size:15px;line-height:20px;color:#6B6458;margin-top:2px">Every template opens in the same editor</div></div>
<div style="padding:0 16px"><div style="margin-top:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${[[I.doc, "Blank", "Just write", "note", true], [I.fx, "Sheet", "Formulas", "sheet"], [I.chart, "Budget", "Monthly", "sheet"], [I.lock, "Pass", "Secrets", "pass"], [I.cal, "Date", "Reminders", "date"], [I.list, "Form", "Fields", "form"], [I.board, "Canvas", "Free layout", "canvas"], [I.pen, "Drawing", "Pen first", "draw"], [I.image, "Gallery", "Photos", "canvas"]].map(([a, b, c, d, e]) => tplCard(a as string, b as string, c as string, d as any, !!e)).join("")}</div>
<div style="margin:20px 4px 0;font-size:20px;font-weight:700">Your templates</div>
<div style="margin-top:8px;border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB">${[["Weekly review", "Checklist, table", I.check], ["Trip plan", "Table, photos, packing list", I.image]].map(([a, b, c], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}display:flex;align-items:center;gap:12px;padding:11px 14px 11px 12px"><span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#EFEBE2;color:#6B6458">${svg(c, 20)}</span><span style="flex:1"><span style="display:block;font-size:17px;line-height:22px;font-weight:600">${a}</span><span style="display:block;font-size:15px;line-height:20px;color:#6B6458">${b}</span></span>${svg(I.chev, 16, 2)}</div>`).join("")}</div></div>`, "", { top: topBar([I.search]), bg: BEIGE, pad: "0" });
const miniLayout = (l: Layout) => {
  const r = (x: number, y: number, w: number, h2: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h2}" rx="3" fill="currentColor"/>`;
  return `<svg width="44" height="30" viewBox="0 0 44 30">${l === "Grid" ? r(0, 0, 25, 30) + r(27, 0, 17, 14) + r(27, 16, 17, 14) : l === "Columns" ? r(0, 0, 21, 18) + r(0, 20, 21, 10) + r(23, 0, 21, 10) + r(23, 12, 21, 18) : l === "Row" ? r(0, 6, 13, 18) + r(15, 6, 14, 18) + r(31, 6, 13, 18) : r(0, 2, 44, 12) + r(0, 16, 44, 12)}</svg>`;
};
boards["PhoneNoteGallery"] = phone("Compact · Phone · Photo gallery layouts", `${head("Trips", "Lisbon, October", [])}<div style="margin-top:4px">${sel("Gallery · Columns", gallery("Columns", 1.05))}</div>`, sheetOpen("Gallery layout", `<div style="margin-top:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${(["Grid", "Columns", "Row", "Flat"] as Layout[]).map((l) => `<div style="padding:14px 2px 11px;border-radius:999px;display:flex;flex-direction:column;align-items:center;gap:8px;background:#FDFCF9;color:${l === "Columns" ? PINK : "#6B6458"};box-shadow:${l === "Columns" ? `0 0 0 2px ${PINK}` : "0 0 0 1px #E3DCCB inset"}">${miniLayout(l)}<span style="font-size:13px;font-weight:600;color:#1C1C1E">${l}</span></div>`).join("")}</div>
<div style="margin-top:14px;border-radius:20px;corner-shape:squircle;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset">${[["Spacing", "Cosy"], ["Corners", "Rounded"], ["Captions", "Off"]].map(([a, b], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}height:46px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;font-size:16px"><span>${a}</span><span style="color:#6B6458">${b}</span></div>`).join("")}</div>`), { top: EDIT_TOP, fade: false });

const bHead = (t: string, sub: string) => `<div style="padding:4px 20px 0"><div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">${t}</div><div style="font-size:15px;line-height:20px;color:${MUT};margin-top:2px">${sub}</div></div>`;
const bGroup = (rows: string[], mt = 14) => `<div style="margin:${mt}px 16px 0;border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB">${rows.map((r, i) => `<div style="${i ? "border-top:1px solid #EFEBE2" : ""}">${r}</div>`).join("")}</div>`;
const bHd = (t: string, top = 20) => `<div style="padding:${top}px 20px 4px;font-size:20px;font-weight:700">${t}</div>`;
const bBar = `<div style="position:absolute;left:16px;right:16px;bottom:24px;z-index:6;display:flex;gap:10px;align-items:center"><div style="flex:1;height:48px;display:flex;align-items:center;gap:10px;padding:0 16px;border-radius:999px;background:rgba(253,252,249,.94);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 6px 20px rgba(40,30,0,.1);color:${MUT};font-size:17px">${svg(I.search)}Search</div><button aria-label="New note" style="width:48px;height:48px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:#FBEFF0;color:#9E3B4F;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)">${svg(I.compose ?? "M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6M17.5 3.5l3 3L12 15l-4 1 1-4z")}</button></div>`;
const bTop = (right = [I.more]) => topBar(right);
const brow = (icon: string, kind: keyof typeof T, title: string, sub: string, trail = "") => `<div style="display:flex;align-items:center;gap:12px;padding:11px 14px 11px 12px"><span style="width:40px;height:40px;flex-shrink:0;border-radius:12px;corner-shape:squircle;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]}">${svg(icon, 20)}</span><span style="flex:1;min-width:0"><span style="display:block;font-size:17px;line-height:22px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</span><span style="display:block;font-size:15px;line-height:20px;color:${MUT};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sub}</span></span>${trail || svg(I.chev, 16, 2)}</div>`;
const chipsRow = (items: string[]) => `<div style="display:flex;gap:8px;padding:12px 20px 0">${items.map((t, i) => `<span style="height:32px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:15px;font-weight:600;${i === 0 ? "background:#1C1C1E;color:#fff" : "background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset;color:#1C1C1E"}">${t}</span>`).join("")}</div>`;
const lineTabs = (active: string) => `<div style="display:flex;gap:8px;padding:12px 20px 0;border-bottom:1px solid #E3DCCB;margin:0">${[["Table", I.table], ["Board", I.board], ["Calendar", I.cal], ["Gallery", I.grid]].map(([t, d]) => `<span style="padding:0 2px 9px;display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:600;${t === active ? `color:#1C1C1E;box-shadow:inset 0 -2px 0 ${PINK}` : `color:${MUT}`}">${svg(d, 15, 2)}${t}</span>`).join("")}</div>`;

boards["PhoneGraph"] = phone("Compact · Phone · Graph view", `${bHead("Graph", "9 notes · 11 links")}${chipsRow(["All", "Tags", "Folder"])}<div style="margin:14px 16px 0;border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB">${graph(361, 520)}</div>`, bBar, { top: bTop([I.search]), bg: BEIGE, pad: "0" });
const dbRow = (a: string, st: string, r: string) => brow(I.doc, "note", a, st === "To read" ? "Not started" : r !== "–" ? "★ " + r : "In progress", statusChip(st));
boards["PhoneDbTable"] = phone("Compact · Phone · Folder as a database · Table", `${bHead("Reading list", "5 notes · Database")}${lineTabs("Table")}${bGroup(books.map(([a, st, r]) => dbRow(a, st, r)))}`, bBar, { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0" });
boards["PhoneDbBoard"] = phone("Compact · Phone · Folder as a database · Board", `${bHead("Reading list", "5 notes · Database")}${lineTabs("Board")}<div style="margin-top:14px;padding:0 16px;display:flex;gap:12px;overflow:hidden">${["To read", "Reading", "Done"].map((col) => `<div style="width:236px;flex-shrink:0"><div style="display:flex;align-items:center;gap:8px;padding:0 4px 8px">${statusChip(col)}<span style="font-size:13px;color:${MUT}">${books.filter((b) => b[1] === col).length}</span></div>${bGroup(books.filter((b) => b[1] === col).map(([a, , r, d]) => `<div style="padding:12px 14px"><div style="font-size:17px;line-height:22px;font-weight:600">${a}</div><div style="font-size:15px;line-height:20px;color:${MUT}">${r !== "–" ? "★ " + r + " · " + d : "Not rated"}</div></div>`), 0)}</div>`).join("")}</div>`, bBar, { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0" });
boards["PhoneCapture"] = phone("Compact · Phone · Capture and Inbox", `${bHead("Inbox", "4 captured · nothing filed yet")}${bGroup([brow(I.clip, "form", "How tram 28 works", "Clipped from a web page · 2 min ago"), brow(I.scan, "pass", "Hotel confirmation", "Scanned · 3 pages · searchable"), brow(I.mic, "date", "Voice note, 0:42", "Transcript ready"), brow(I.doc, "note", "Ask Dan about the pipe", "Quick note · yesterday")])}`, sheetOpen("Capture", `<div style="margin-top:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[[I.doc, "Note", "Quick", "note"], [I.scan, "Scan", "Document", "pass"], [I.mic, "Voice", "Record", "date"], [I.image, "Photo", "Library", "canvas"]].map(([a, b, c, d]) => tile(a, b, c, d as any)).join("")}</div>`), { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0", fade: false });

// the existing Start-as picker is the template picker: a book is a folder now, so swap that tile for Budget
{
  const f = `${DIR}/PhoneNoteEmpty.dc.html`;
  let e = readFileSync(f, "utf8");
  if (e.includes("border-radius: 16px; corner-shape: squircle; display: flex; flex-direction: column; align-items: center; gap: 5px")) {
    e = e.replaceAll("padding: 9px 2px 8px; border: 0; border-radius: 16px; corner-shape: squircle", "padding: 12px 2px 11px; border: 0; border-radius: 999px; corner-shape: round").replaceAll("width: 36px; height: 36px; border-radius: 12px", "width: 40px; height: 40px; border-radius: 50%");
    writeFileSync(f, e);
  }
  if (e.includes(">Chapters</span>")) {
    e = e.replace("background: #F7E3E5; color: #9E3B4F", "background: #E6F1E8; color: #248A3D").replace(/<path d="M6 4h11a1 1 0 0 1 1 1v14H7a2 2 0 0 0-2 2V5a1 1 0 0 1 1-1zM5 19a2 2 0 0 1 2-2h11"\/>/, `<path d="${I.chart}"/>`).replace(">Book</span>", ">Budget</span>").replace(">Chapters</span>", ">Sheet template</span>");
    writeFileSync(f, e);
  }
}

// ───────────── refine pass: Date, Form, Ink, Pass, Links, Graph, Database table, Capture ─────────────
const settingRow = (label: string, right: string, first = false) => `<div style="${first ? "" : "border-top:1px solid #EFEBE2;"}height:50px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;font-size:17px"><span>${label}</span>${right}</div>`;
const toggle = (on = true) => `<span style="width:51px;height:31px;border-radius:16px;background:${on ? PINK : "#D9D2C1"};position:relative;flex-shrink:0"><span style="position:absolute;${on ? "right" : "left"}:2px;top:2px;width:27px;height:27px;border-radius:14px;background:#fff;box-shadow:0 2px 4px rgba(40,30,0,.25)"></span></span>`;
const card = (rows: string, mt = 14) => `<div style="margin-top:${mt}px;border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid ${LINE}">${rows}</div>`;

// DATE: a hero with a countdown ring
{
  const C = 2 * Math.PI * 34, frac = 18 / 30;
  boards["PhoneNoteDate"] = phone(
    "Compact · Phone · Date and reminders (Date template)",
    `${head("People", "Imara's birthday", ["family"], ["date", "Date"])}
<div style="position:relative;margin-top:4px;padding:20px 20px 18px;border-radius:30px;corner-shape:squircle;background:linear-gradient(155deg,#DCEFEB,#F4FAF8 75%);box-shadow:0 0 0 1px #CBE3DF inset;overflow:hidden">
<svg width="220" height="220" viewBox="0 0 220 220" style="position:absolute;right:-70px;top:-70px;opacity:.5"><circle cx="110" cy="110" r="60" fill="none" stroke="#BFDDD8" stroke-width="1"/><circle cx="110" cy="110" r="84" fill="none" stroke="#BFDDD8" stroke-width="1"/><circle cx="110" cy="110" r="108" fill="none" stroke="#BFDDD8" stroke-width="1"/></svg>
<div style="position:relative;display:flex;align-items:center;justify-content:space-between">
<div><div style="font-size:12px;line-height:16px;font-weight:700;letter-spacing:.8px;color:#2F7F78">DECEMBER · SATURDAY</div><div style="${serif};font-size:84px;line-height:84px;font-weight:500;letter-spacing:-3px;color:#1F5F59;margin-top:6px">16</div></div>
<div style="position:relative;width:92px;height:92px"><svg width="92" height="92" viewBox="0 0 92 92" style="transform:rotate(-90deg)"><circle cx="46" cy="46" r="34" fill="none" stroke="rgba(47,127,120,.18)" stroke-width="8"/><circle cx="46" cy="46" r="34" fill="none" stroke="#2F7F78" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}"/></svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-size:26px;line-height:28px;font-weight:700;color:#1F5F59">12</span><span style="font-size:11px;line-height:13px;font-weight:600;color:#2F7F78">days</span></div></div></div>
<div style="position:relative;margin-top:14px;display:flex;align-items:center;gap:8px"><span style="font-size:22px;line-height:26px;font-weight:700;letter-spacing:-.2px">Turns 34</span><span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;background:rgba(255,255,255,.75);color:#2F7F78">${svg(I.bell, 12, 2)}Reminder on</span></div></div>
${card(settingRow("Repeats", `<span style="color:${MUT}">Every year</span>`, true) + settingRow("Remind me", toggle()) + settingRow("When", `<span style="color:${MUT}">1 day before, 9:00</span>`))}
<div style="margin-top:16px">${para("Gift ideas. She mentioned the ceramics class twice.")}</div>
${sp(6)}${checkRow(true, "Order the book")}${checkRow(false, "Wrap and write a card")}${checkRow(false, "Book dinner", "Sat")}`,
    toolbar("check"),
  );
}

// FORM: a receipt with its amount first
{
  const rcpt = `<div style="width:64px;height:84px;flex-shrink:0;border-radius:10px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 .5px rgba(40,30,0,.16),0 6px 14px rgba(40,30,0,.14);transform:rotate(-3deg);padding:9px 8px;overflow:hidden"><div style="height:5px;width:60%;border-radius:2px;background:#C4A15A;margin-bottom:6px"></div>${[90, 70, 84, 60, 76, 50].map((w) => `<div style="height:3px;width:${w}%;border-radius:2px;background:#E7E2D6;margin-bottom:5px"></div>`).join("")}<div style="height:5px;width:48%;border-radius:2px;background:#1C1C1E;margin-top:8px;margin-left:auto"></div></div>`;
  const fld = (icon: string, a: string, b: string, first = false) => `<div style="${first ? "" : "border-top:1px solid #EFEBE2;"}height:50px;padding:0 14px 0 12px;display:flex;align-items:center;gap:12px"><span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:${T.form[0]};color:${T.form[1]}">${svg(icon, 16)}</span><span style="flex:1;font-size:16px;color:${MUT}">${a}</span><span style="font-size:16px;font-weight:500">${b}</span></div>`;
  boards["PhoneNoteForm"] = phone(
    "Compact · Phone · Fields and lines (Form template)",
    `${head("Receipts", "Hardware store", ["home"], ["form", "Receipt"])}
<div style="margin-top:4px;padding:16px;border-radius:26px;corner-shape:squircle;background:linear-gradient(150deg,#F8ECD6,#FDF7EA 80%);box-shadow:0 0 0 1px #EBD9B4 inset;display:flex;align-items:center;gap:16px">${rcpt}<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600;color:${T.form[1]}">Brico Depot</div><div style="${mono};font-size:36px;line-height:42px;font-weight:600;letter-spacing:-1px">€39.00</div><div style="font-size:14px;color:${MUT}">Oct 14 · Visa 4821</div></div></div>
${card(fld(I.folder, "Category", "Home repair", true) + fld(I.cal, "Date", "Oct 14") + fld(I.lock, "Paid with", "Visa 4821"))}
<div style="padding:16px 4px 6px;display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:20px;font-weight:700">Items</span><span style="font-size:14px;color:${MUT}">3 lines</span></div>
${card([["Wall plugs", "2 × 4.20", "8.40"], ["Paint roller", "1 × 12.90", "12.90"], ["Silicone", "3 × 5.90", "17.70"]].map(([a, b, c], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}display:flex;align-items:center;justify-content:space-between;padding:11px 16px"><span><span style="display:block;font-size:17px;line-height:22px;font-weight:500">${a}</span><span style="display:block;font-size:14px;color:${MUT};${mono}">${b}</span></span><span style="${mono};font-size:17px">${c}</span></div>`).join("") + `<div style="border-top:1px solid ${LINE};display:flex;justify-content:space-between;padding:13px 16px;background:#F8F4EA;font-weight:700;font-size:18px"><span>Total</span><span style="${mono}">39.00</span></div>`, 0)}`,
    toolbar("table"),
  );
}

// INK: a real sketch, handwriting, and a proper pen tray
{
  const pen = `fill="none" stroke="${PEN}" stroke-linecap="round" stroke-linejoin="round"`;
  const sketch = `<div style="position:relative;margin-top:10px;height:210px;border-radius:18px;corner-shape:squircle;background:repeating-linear-gradient(#FFFDF8 0 27px,#EFE9DA 27px 28px);box-shadow:0 0 0 1.5px ${PINK}"><span style="position:absolute;left:12px;top:-11px;height:20px;padding:0 8px;border-radius:10px;display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#fff;background:${PINK}">${svg(I.pen, 11, 2.4)}Ink · pinned to paragraph</span>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" rel="stylesheet">
<svg width="100%" height="210" viewBox="0 0 349 210" style="position:absolute;inset:0"><rect x="30" y="34" width="250" height="150" rx="3" fill="rgba(231,169,59,.14)" stroke="none"/><path d="M28 38 C 90 34, 190 40, 284 36 C 286 80, 282 130, 284 186 C 200 190, 100 182, 30 188 C 27 140, 31 90, 28 38" ${pen} stroke-width="2.6"/><path d="M96 34 V26 H186 V34 M96 30 H186" ${pen} stroke-width="2"/><path d="M52 62 h46 v26 h-46 z M75 66 a7 7 0 1 0 .1 0" ${pen} stroke-width="2.2"/><path d="M128 112 C 130 106, 232 108, 236 114 C 240 140, 238 156, 232 160 C 190 164, 150 162, 130 158 C 124 140, 126 124, 128 112" ${pen} stroke-width="2.4"/><path d="M82 94 C 88 106, 96 112, 124 122 M124 122 L112 120 M124 122 L118 111" ${pen} stroke-width="2"/></svg>
<span style="position:absolute;left:104px;top:8px;font-family:'Caveat','Bradley Hand','Segoe Script',cursive;font-size:21px;color:${PEN};transform:rotate(-2deg)">window</span><span style="position:absolute;left:46px;top:92px;font-family:'Caveat','Bradley Hand','Segoe Script',cursive;font-size:23px;color:${PEN};transform:rotate(-4deg)">sink?</span><span style="position:absolute;left:150px;top:122px;font-family:'Caveat','Bradley Hand','Segoe Script',cursive;font-size:26px;color:${PEN};transform:rotate(-2deg)">island</span><span style="position:absolute;right:14px;top:96px;font-family:'Caveat','Bradley Hand','Segoe Script',cursive;font-size:20px;color:${ROSE};transform:rotate(86deg)">3.4 m</span></div>`;
  const swatch = (c: string, on = false) => `<span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;${on ? `box-shadow:0 0 0 2px ${c}` : ""}"><span style="width:20px;height:20px;border-radius:50%;background:${c};box-shadow:0 0 0 1px rgba(255,255,255,.6) inset"></span></span>`;
  const tool = (d: string, on = false) => `<span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;${on ? `background:${ROSET};color:${ROSE}` : "color:#24221F"}">${svg(d, 21)}</span>`;
  boards["PhoneNoteInk"] = phone(
    "Compact · Phone · Pen inside the note",
    `${head("Home", "Kitchen idea", ["plans"])}${para("Move the sink under the window and keep the island, or swap them.")}${sketch}<div style="margin-top:16px">${para("Measure the wall first. Ask Dan about the pipe.")}</div>`,
    `<div style="position:absolute;left:12px;right:12px;bottom:20px;z-index:6;border-radius:30px;corner-shape:squircle;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 10px 28px rgba(40,30,0,.14);padding:8px 10px"><div style="display:flex;align-items:center;justify-content:space-between"><div style="display:flex;gap:0">${tool(I.pen, true)}${tool("M4 20l3-1 8-8-2-2-8 8zM15 8l3-3 2 2-3 3")}${tool("M5 19h14M7 15l6-9 4 3-6 9z")}${tool(I.eraser)}${tool(I.lasso)}</div><div style="display:flex;align-items:center;gap:2px"><span style="width:1px;height:24px;background:${LINE};margin-right:6px"></span>${swatch("#1C1C1E")}${swatch(PEN, true)}${swatch(PINK)}</div></div><div style="display:flex;align-items:center;gap:12px;margin-top:4px;padding:0 6px 2px"><span style="display:inline-flex;gap:3px;align-items:center">${[3, 5, 8].map((d, i) => `<span style="width:${d + 6}px;height:${d + 6}px;border-radius:50%;background:${i === 1 ? "#1C1C1E" : "#C9C1AE"}"></span>`).join("")}</span><span style="flex:1;height:4px;border-radius:2px;background:${LINE}"></span><span style="width:38px;height:38px;border-radius:50%;display:grid;place-items:center">${svg("M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", 19)}</span><span style="width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg("M5 12l5 5L20 7", 20, 2.2)}</span></div></div>`,
    { top: EDIT_TOP, fade: false },
  );
}

// PASS: a wallet card, secrets as a quiet list
{
  const passCard = `<div style="position:relative;margin-top:4px;height:196px;border-radius:26px;corner-shape:squircle;overflow:hidden;background:linear-gradient(145deg,#6A92C7,#35598F);color:#fff;box-shadow:0 14px 30px rgba(53,89,143,.35)"><svg width="360" height="200" viewBox="0 0 360 200" style="position:absolute;inset:0;opacity:.16"><circle cx="300" cy="40" r="60" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="300" cy="40" r="90" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="300" cy="40" r="120" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="300" cy="40" r="150" fill="none" stroke="#fff" stroke-width="1.2"/></svg>
<div style="position:relative;padding:18px 20px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:12px;font-weight:700;letter-spacing:1.6px;opacity:.9">PASSPORT</span><span style="width:34px;height:26px;border-radius:7px;background:linear-gradient(135deg,#F3D98B,#C9A24A);opacity:.95"></span></div><div><div style="font-size:12px;opacity:.75;margin-bottom:2px">Number</div><div style="${mono};font-size:26px;letter-spacing:3px;font-weight:500">•••• ••••</div></div><div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div style="font-size:11px;opacity:.7">Holder</div><div style="font-size:16px;font-weight:600;letter-spacing:.3px">Imara Teru</div></div><span style="height:34px;padding:0 14px;border-radius:17px;display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;background:rgba(255,255,255,.22);backdrop-filter:blur(8px)">${svg(I.eye, 16, 2)}Reveal</span></div></div></div>`;
  const sfld = (a: string, b: string, secret: boolean, first = false) => `<div style="${first ? "" : "border-top:1px solid #EFEBE2;"}height:52px;padding:0 16px;display:flex;align-items:center;justify-content:space-between"><span style="font-size:16px;color:${MUT}">${a}</span><span style="display:inline-flex;align-items:center;gap:8px;${mono};font-size:17px;${secret ? "letter-spacing:3px" : ""}">${b}${secret ? `<span style="color:${T.pass[1]}">${svg(I.lock, 16, 2)}</span>` : ""}</span></div>`;
  boards["PhoneNotePass"] = phone(
    "Compact · Phone · Secret blocks (Pass template)",
    `${head("Documents", "Passport", ["travel"], ["pass", "Pass"])}${passCard}${card(sfld("Number", "••••••••", true, true) + sfld("Issued by", "••••••", true) + sfld("Expires", "Mar 2031", false), 16)}
<div style="margin-top:12px;display:flex;align-items:center;gap:8px;padding:0 6px;font-size:13px;line-height:17px;color:${T.pass[1]}">${svg(I.lock, 15, 2)}Hidden from search, never published, locked when you leave.</div>
${sp(14)}${checkRow(false, "Book renewal appointment", "Mar")}`,
    toolbar("lock"),
  );
}

// LINKS: a proper mention menu and tidy backlinks
{
  const hit = (t: string) => t.replace(/^Lis/, `<b style="color:${ROSE}">Lis</b>`);
  const mrow = (a: string, b: string, ic: string, k: keyof typeof T, on = false) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;margin:0 6px;border-radius:14px;${on ? `background:${ROSET}` : ""}"><span style="width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:${T[k][0]};color:${T[k][1]}">${svg(ic, 16)}</span><span style="flex:1"><span style="display:block;font-size:15px;line-height:19px;font-weight:600">${hit(a)}</span><span style="display:block;font-size:12.5px;line-height:16px;color:${MUT}">${b}</span></span>${on ? `<span style="font-size:11px;font-weight:600;color:${ROSE}">↩</span>` : ""}</div>`;
  const snip = (a: string, pre: string, post: string) => `<div style="padding:12px 16px"><div style="font-size:16px;line-height:20px;font-weight:600">${a}</div><div style="${serif};font-size:16px;line-height:23px;color:#4A453C;margin-top:2px">…${pre} <span style="padding:0 4px;border-radius:5px;background:${ROSET};color:${ROSE}">Packing list</span> ${post}</div></div>`;
  boards["PhoneNoteLinks"] = phone(
    "Compact · Phone · Links, mentions and backlinks",
    `${head("Trips", "Packing list", ["travel"])}${para(`Everything for ${linkChip("Lisbon, October")} fits in the small bag. Ask about <span style="color:${ROSE};background:${ROSET};padding:0 3px;border-radius:5px">[[Lis</span>`)}
<div style="margin:8px 0 0 10px;width:292px;border-radius:22px;corner-shape:squircle;background:rgba(253,252,249,.97);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 18px 44px rgba(40,30,0,.2);padding:8px 0 6px"><div style="padding:4px 16px 6px;font-size:11.5px;font-weight:700;letter-spacing:.5px;color:${MUT}">LINK TO NOTE</div>${mrow("Lisbon, October", "Trips · edited today", I.doc, "note", true)}${mrow("Lisbon hotels", "Notes · table", I.table, "sheet")}${mrow("List of chargers", "Home · checklist", I.check, "note")}<div style="margin:4px 6px 0;padding:8px 10px;border-top:1px solid #EFEBE2;display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:${ROSE}"><span style="width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.plus, 13, 2.6)}</span>Create “Lis” as a new note</div></div>
<div style="margin-top:22px;padding:0 4px 8px;display:flex;align-items:center;gap:8px"><span style="font-size:20px;font-weight:700">Linked from</span><span style="height:22px;min-width:22px;padding:0 7px;border-radius:11px;display:inline-grid;place-items:center;font-size:12px;font-weight:700;background:${ROSET};color:${ROSE}">3</span></div>
${card(snip("Lisbon, October", "see", "before Friday") + `<div style="border-top:1px solid #EFEBE2">${snip("Weekend bag", "same list as", "minus the jacket")}</div>`, 0)}`,
    "",
    { top: topBar([I.hist, I.more]) },
  );
}

// GRAPH: soft, spatial, 2026
function graph2(w: number, h: number, k = 1) {
  type N = [number, number, number, keyof typeof T, string, string, boolean?];
  const nodes: N[] = [
    [0.5, 0.44, 66, "note", "Lisbon, October", I.doc, true], [0.2, 0.22, 40, "note", "Packing list", I.check], [0.8, 0.2, 42, "sheet", "Flights", I.table], [0.82, 0.62, 38, "sheet", "Hotel", I.table],
    [0.2, 0.66, 38, "note", "Travel checklist", I.check], [0.52, 0.84, 34, "pass", "Passport", I.lock], [0.5, 0.12, 30, "date", "Dinner places", I.cal], [0.17, 0.44, 28, "note", "Weekend bag", I.doc], [0.86, 0.4, 28, "sheet", "Budget", I.chart],
  ];
  const edges = [[0, 1], [0, 2], [0, 3], [0, 5], [0, 6], [1, 4], [1, 7], [4, 7], [2, 8], [3, 8], [4, 5]];
  const P = (i: number) => [nodes[i][0] * w, nodes[i][1] * h];
  const paths = edges.map(([a, b]) => {
    const [x1, y1] = P(a), [x2, y2] = P(b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const hot = a === 0 || b === 0;
    return `<path d="M${x1} ${y1} Q${mx - (dy / len) * 22} ${my + (dx / len) * 22} ${x2} ${y2}" fill="none" stroke="${hot ? PINK : "rgba(40,30,0,.16)"}" stroke-opacity="${hot ? 0.55 : 1}" stroke-width="${hot ? 1.8 : 1.2}" stroke-linecap="round"/>`;
  }).join("");
  const dots = nodes.map(([x, y, s, kind, label, ic, hub]) => {
    const sz = Math.round(s * k);
    const circle = hub
      ? `<span style="position:absolute;left:${x * w - sz / 2}px;top:${y * h - sz / 2}px;width:${sz}px;height:${sz}px;border-radius:50%;display:grid;place-items:center;color:#fff;background:linear-gradient(145deg,#E48AA5,${PINK});box-shadow:0 0 0 6px rgba(209,105,136,.16),0 0 0 14px rgba(209,105,136,.08),0 10px 24px rgba(209,105,136,.4)">${svg(ic, Math.round(sz * 0.4), 1.9)}</span>`
      : `<span style="position:absolute;left:${x * w - sz / 2}px;top:${y * h - sz / 2}px;width:${sz}px;height:${sz}px;border-radius:50%;display:grid;place-items:center;background:${T[kind][0]};color:${T[kind][1]};box-shadow:0 0 0 3px #fff,0 6px 14px rgba(40,30,0,.14)">${svg(ic, Math.round(sz * 0.44))}</span>`;
    const pill = `<span style="position:absolute;left:${x * w}px;top:${y * h + sz / 2 + 6}px;transform:translateX(-50%);height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;white-space:nowrap;font-size:${Math.round((hub ? 13 : 12) * (k > 1 ? 1.05 : 1))}px;font-weight:${hub ? 700 : 600};background:rgba(253,252,249,.88);backdrop-filter:blur(8px);box-shadow:0 0 0 .5px rgba(40,30,0,.12),0 2px 6px rgba(40,30,0,.08)">${label}</span>`;
    return circle + pill;
  }).join("");
  return `<div style="position:relative;width:${w}px;height:${h}px;overflow:hidden;background-image:radial-gradient(rgba(40,30,0,.11) 1px,transparent 1.3px);background-size:20px 20px"><svg width="${w}" height="${h}" style="position:absolute;inset:0">${paths}</svg>${dots}</div>`;
}
boards["PhoneGraph"] = phone(
  "Compact · Phone · Graph view",
  `${bHead("Graph", "9 notes · 11 links")}${chipsRow(["All", "Tags", "Folder", "Depth 2"])}
<div style="margin:14px 16px 0;border-radius:28px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;box-shadow:0 0 0 1px ${LINE} inset">${graph2(361, 470)}</div>
<div style="position:absolute;left:16px;right:16px;bottom:88px;z-index:6;padding:12px 12px 12px 14px;border-radius:24px;corner-shape:squircle;background:rgba(253,252,249,.94);backdrop-filter:blur(14px);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 12px 30px rgba(40,30,0,.16);display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.doc, 20)}</span><span style="flex:1;min-width:0"><span style="display:block;font-size:16px;font-weight:700">Lisbon, October</span><span style="display:block;font-size:13px;color:${MUT}">5 links · #travel #2026</span></span><span style="height:36px;padding:0 16px;border-radius:18px;display:inline-flex;align-items:center;font-size:15px;font-weight:600;background:${ROSET};color:${ROSE}">Open</span></div>`,
  bBar, { top: bTop([I.search]), bg: BEIGE, pad: "0" },
);

// DATABASE table: grouped by status, covers, ratings and a progress strip
{
  const authors: Record<string, string> = { "The Salt Road": "Imara Teru", "Small Gods": "Terry Pratchett", Piranesi: "Susanna Clarke", Dune: "Frank Herbert", Hyperion: "Dan Simmons" };
  const stars = (r: string) => (r === "–" ? "" : `<span style="color:#E7A93B;letter-spacing:1px;font-size:13px">${"★".repeat(Math.floor(+r))}${+r % 1 ? "½" : ""}</span>`);
  const cover = (i: number) => `<span style="width:40px;height:56px;flex-shrink:0;border-radius:6px 9px 9px 6px;background:linear-gradient(160deg,${PAL[i % 6][0]},${PAL[i % 6][1]});box-shadow:inset 3px 0 0 rgba(255,255,255,.3),0 3px 8px rgba(40,30,0,.2)"></span>`;
  const idx = (n: string) => books.findIndex((b) => b[0] === n);
  const drow = ([a, st, r, d]: string[]) => `<div style="display:flex;align-items:center;gap:12px;padding:10px 14px 10px 12px">${cover(idx(a) + 3)}<span style="flex:1;min-width:0"><span style="display:block;font-size:17px;line-height:22px;font-weight:600">${a}</span><span style="display:block;font-size:14px;line-height:19px;color:${MUT}">${authors[a]}</span><span style="display:flex;align-items:center;gap:8px;margin-top:1px">${stars(r) || `<span style="font-size:13px;color:#9A9384">Not rated</span>`}${d !== "–" ? `<span style="font-size:13px;color:#9A9384">· ${d}</span>` : ""}</span></span>${svg(I.chev, 16, 2)}</div>`;
  const grp = (st: string) => `<div style="padding:18px 20px 6px;display:flex;align-items:center;gap:8px">${statusChip(st)}<span style="font-size:13px;color:${MUT}">${books.filter((b) => b[1] === st).length}</span></div>${bGroup(books.filter((b) => b[1] === st).map(drow), 0)}`;
  const strip = `<div style="margin:14px 20px 0"><div style="display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px"><span style="flex:2;background:#D9D2C1;border-radius:4px 0 0 4px"></span><span style="flex:1;background:#E58B63"></span><span style="flex:2;background:#4FA466;border-radius:0 4px 4px 0"></span></div><div style="display:flex;justify-content:space-between;margin-top:6px;font-size:13px;color:${MUT}"><span>2 to read</span><span>1 reading</span><span>2 done</span></div></div>`;
  boards["PhoneDbTable"] = phone("Compact · Phone · Folder as a database · Table", `${bHead("Reading list", "5 notes · grouped by Status")}${lineTabs("Table")}${strip}${grp("Reading")}${grp("To read")}${grp("Done")}`, bBar, { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0" });
}

// CAPTURE: write, speak, scan, clip, and what is on the clipboard
boards["PhoneCapture"] = phone(
  "Compact · Phone · Capture and Inbox",
  `${bHead("Inbox", "4 captured · nothing filed yet")}${bGroup([brow(I.clip, "form", "How tram 28 works", "Clipped from a web page · 2 min ago"), brow(I.scan, "pass", "Hotel confirmation", "Scanned · 3 pages · searchable"), brow(I.mic, "date", "Voice note, 0:42", "Transcript ready"), brow(I.doc, "note", "Ask Dan about the pipe", "Quick note · yesterday")])}`,
  sheetOpen("Capture", `<div style="margin-top:6px;height:52px;border-radius:26px;background:#FDFCF9;box-shadow:0 0 0 1px ${LINE} inset;display:flex;align-items:center;gap:10px;padding:0 6px 0 18px"><span style="flex:1;font-size:17px;color:#9A9384">Write something…</span><span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.mic, 20)}</span></div>
<div style="margin-top:12px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[[I.scan, "Scan", "Document", "pass"], [I.image, "Photo", "Library", "canvas"], [I.clip, "Clip", "A web page", "form"], [I.pen, "Sketch", "Pen first", "draw"]].map(([a, b, c, d]) => tile(a, b, c, d as any)).join("")}</div>
<div style="margin-top:12px;padding:10px 10px 10px 14px;border-radius:22px;corner-shape:squircle;background:#FDFCF9;box-shadow:0 0 0 1px ${LINE} inset;display:flex;align-items:center;gap:12px"><span style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:${T.form[0]};color:${T.form[1]}">${svg(I.link, 18)}</span><span style="flex:1;min-width:0"><span style="display:block;font-size:13px;color:${MUT}">On your clipboard</span><span style="display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">tram28.pt/how-it-works</span></span><span style="height:34px;padding:0 16px;border-radius:17px;display:inline-flex;align-items:center;font-size:15px;font-weight:600;background:${ROSET};color:${ROSE}">Add</span></div>`),
  { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0", fade: false },
);

// ───────────── more database views and the tag list ─────────────
{
  // Calendar: December with books on their finish dates
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const marks: Record<number, [string, string]> = { 3: ["Small Gods", "#4FA466"], 11: ["Dune", "#4FA466"], 20: ["The Salt Road", "#E58B63"], 27: ["Piranesi", "#9A9384"] };
  const cell = (n: number) => {
    const today = n === 4, m = marks[n];
    return `<div style="height:62px;display:flex;flex-direction:column;align-items:center;gap:4px;padding-top:6px"><span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:16px;${today ? `background:${PINK};color:#fff;font-weight:700` : ""}">${n}</span>${m ? `<span style="width:6px;height:6px;border-radius:50%;background:${m[1]}"></span>` : ""}</div>`;
  };
  const grid = Array.from({ length: 31 }, (_, i) => cell(i + 1));
  const lead = Array.from({ length: 1 }, () => `<div></div>`);
  const agenda = (d: string, t: string, a: string, col: string, st: string) => `<div style="display:flex;align-items:center;gap:12px;padding:12px 14px"><span style="width:44px;text-align:center"><span style="display:block;font-size:12px;font-weight:700;color:${MUT}">${d.split(" ")[0]}</span><span style="display:block;font-size:22px;line-height:24px;font-weight:700">${d.split(" ")[1]}</span></span><span style="width:4px;align-self:stretch;border-radius:2px;background:${col}"></span><span style="flex:1"><span style="display:block;font-size:17px;font-weight:600">${t}</span><span style="display:block;font-size:14px;color:${MUT}">${a}</span></span>${statusChip(st)}</div>`;
  boards["PhoneDbCalendar"] = phone(
    "Compact · Phone · Folder as a database · Calendar",
    `${bHead("Reading list", "5 notes · by Finished")}${lineTabs("Calendar")}
<div style="margin:14px 16px 0;border-radius:24px;corner-shape:squircle;background:#FDFCF9;border:1px solid ${LINE};padding:12px 8px 6px"><div style="display:flex;align-items:center;justify-content:space-between;padding:0 8px 8px"><span style="font-size:20px;font-weight:700">December 2026</span><span style="display:flex;gap:6px">${["M15 5l-7 7 7 7", "M9 5l7 7-7 7"].map((d) => `<span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#F3EFE6">${svg(d, 16, 2.2)}</span>`).join("")}</span></div><div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:12px;font-weight:700;color:${MUT};padding-bottom:2px">${days.map((d) => `<span>${d}</span>`).join("")}</div><div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center">${[...Array.from({ length: 1 }, () => "<div></div>"), ...grid].join("")}</div></div>
<div style="padding:18px 20px 6px;font-size:20px;font-weight:700">Coming up</div>${bGroup([agenda("DEC 20", "The Salt Road", "Imara Teru", "#E58B63", "Reading"), agenda("DEC 27", "Piranesi", "Susanna Clarke", "#9A9384", "To read")], 0)}`,
    bBar, { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0" },
  );

  // Gallery: covers
  const authors = ["Imara Teru", "Terry Pratchett", "Susanna Clarke", "Frank Herbert", "Dan Simmons"];
  const cov = (i: number, t: string, st: string) => `<div><div style="position:relative;height:196px;border-radius:8px 14px 14px 8px;corner-shape:squircle;background:linear-gradient(160deg,${PAL[(i + 3) % 6][0]},${PAL[(i + 3) % 6][1]});box-shadow:inset 5px 0 0 rgba(255,255,255,.3),0 10px 22px rgba(40,30,0,.2);display:flex;align-items:flex-end;padding:14px"><span style="${serif};font-size:21px;line-height:24px;font-weight:600;color:rgba(255,255,255,.96);text-shadow:0 1px 6px rgba(0,0,0,.2)">${t}</span></div><div style="margin-top:10px;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${authors[i]}</div><div style="margin-top:4px;display:flex">${statusChip(st)}</div></div>`;
  boards["PhoneDbGallery"] = phone(
    "Compact · Phone · Folder as a database · Gallery",
    `${bHead("Reading list", "5 notes · cover as image")}${lineTabs("Gallery")}<div style="margin:18px 20px 0;display:grid;grid-template-columns:1fr 1fr;gap:22px 16px">${books.map(([t, st], i) => cov(i, t, st)).join("")}</div>`,
    bBar, { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0" },
  );

  // Tags: every tag as a capsule, then the notes of one
  const tags: [string, number, string][] = [["travel", 12, "#D16988"], ["2026", 9, "#4A7FBF"], ["home", 7, "#E58B63"], ["family", 5, "#4FA466"], ["plans", 4, "#C4A15A"], ["recipes", 3, "#7B6FC4"], ["receipts", 3, "#2F7F78"]];
  boards["PhoneTags"] = phone(
    "Compact · Phone · Tags",
    `${bHead("Tags", "7 tags · across every folder")}
<div style="padding:16px 20px 0;display:flex;flex-wrap:wrap;gap:10px">${tags.map(([t, n, c], i) => `<span style="height:40px;padding:0 8px 0 14px;border-radius:20px;display:inline-flex;align-items:center;gap:8px;font-size:17px;font-weight:600;${i === 0 ? `background:${c};color:#fff` : `background:#FDFCF9;box-shadow:0 0 0 1px ${LINE} inset`}"><span style="${i === 0 ? "" : `color:${c}`}">#</span>${t}<span style="min-width:24px;height:24px;border-radius:12px;display:grid;place-items:center;padding:0 6px;font-size:13px;${i === 0 ? "background:rgba(255,255,255,.25)" : `background:#F3EFE6;color:${MUT}`}">${n}</span></span>`).join("")}</div>
<div style="padding:22px 20px 6px;display:flex;align-items:baseline;justify-content:space-between"><span style="font-size:20px;font-weight:700">#travel</span><span style="font-size:14px;color:${MUT}">12 notes</span></div>
${bGroup([brow(I.doc, "note", "Lisbon, October", "Trips · edited today"), brow(I.check, "note", "Packing list", "Trips · 3 of 8 done"), brow(I.table, "sheet", "Flights", "Notes · table"), brow(I.lock, "pass", "Passport", "Documents · secret")], 0)}`,
    bBar, { top: bTop([I.search, I.more]), bg: BEIGE, pad: "0" },
  );
}

const wrote: string[] = [];
for (const [k, v] of Object.entries(boards)) {
  writeFileSync(`${DIR}/${k}.dc.html`, v);
  wrote.push(k);
}
for (const c of CFGS) {
  swapMain(c.src, `${c.out}Mixed.dc.html`, `${c.surface} · One note, any blocks`, wideMixed(c));
  swapMain(c.src, `${c.out}Database.dc.html`, `${c.surface} · Folder as a database`, wideDb(c));
  swapMain(c.src, `${c.out}Graph.dc.html`, `${c.surface} · Graph view`, wideGraph(c));
  wrote.push(`${c.out}Mixed`, `${c.out}Database`, `${c.out}Graph`);
}
console.log("wrote", wrote.length, wrote.join(" "));

// ───────────── dual-screen foldable: the note on one panel, an embedded note opened on the other ─────────────
{
  const base = readFileSync(`${DIR}/DuoNotes.dc.html`, "utf8");
  const a = base.indexOf('<div style="position:absolute;inset:0;display:flex;background:#D9D2C1">');
  const hs = base.indexOf('<div style="width:40px;height:960px;background:linear-gradient');
  const he = base.indexOf("</div>", hs) + 6;
  const tail = base.indexOf("\n</div>\n</div>\n</x-dc>");
  if (a < 0 || hs < 0 || tail < 0) throw new Error("DuoNotes structure changed");
  const rows = [[I.doc, "note", "Lisbon, October", "Trips · edited today"], [I.check, "note", "Packing list", "Trips · 3 of 8 done"], [I.table, "sheet", "Flights", "Notes · table"], [I.cal, "date", "Imara's birthday", "People · in 12 days"], [I.lock, "pass", "Passport", "Documents · secret"], [I.doc, "note", "Weekend bag", "Home · checklist"]];
  const listPane = `<div style="width:520px;height:960px;box-sizing:border-box;position:relative;overflow:hidden;background:${BEIGE}"><div style="padding:20px 0 0"><div style="display:flex;align-items:center;justify-content:space-between;padding:0 24px"><span style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">Trips</span><span style="display:flex;gap:8px">${[I.search, I.more].map((d) => `<span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#FDFCF9;box-shadow:0 0 0 1px ${LINE} inset">${svg(d, 19)}</span>`).join("")}</span></div><div style="padding:0 24px;font-size:15px;color:${MUT};margin-top:2px">6 notes</div>${chipsRow(["All", "Notes", "Tables", "Secret"])}<div style="margin-top:6px;margin-left:8px;margin-right:8px">${bGroup(rows.map(([ic, k, t, sub], i) => i === 0 ? `<div style="background:${ROSET};border-radius:18px">${brow(ic, k, t, sub)}</div>` : brow(ic, k, t, sub)), 0)}</div></div></div>`;
  const note = `<div style="width:960px;height:960px;position:relative;overflow:hidden;background:${PAPER}"><section style="width:960px;height:960px;box-sizing:border-box;display:flex;flex-direction:column">${wHeader("Lisbon, October", "Trips · Edited today", [I.clip, I.hist])}<div style="flex:1;min-height:0;overflow:hidden"><div style="max-width:620px;margin:0 auto;padding:44px 24px 0">${wideFlow()}</div></div>${fmtBar}</section></div>`;
  const crease = `<div style="position:absolute;left:519px;top:0;width:2px;height:960px;z-index:20;pointer-events:none;background:linear-gradient(90deg,rgba(40,30,0,.06),rgba(255,255,255,.5))"></div>`;
  const shell = `<div style="position:absolute;inset:0;display:flex;background:${PAPER}">\n${listPane}\n${note}\n${crease}`;
  const out = (base.slice(0, a) + shell + base.slice(tail)).replace(/<title>[^<]*<\/title>/, "<title>Foldable · Dual-screen · One note, any blocks</title>");
  writeFileSync(`${DIR}/DuoMixed.dc.html`, out);
  console.log("wrote DuoMixed");
}
