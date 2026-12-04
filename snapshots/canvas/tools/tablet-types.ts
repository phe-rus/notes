// iPad landscape note-type boards (Budget sheet, Planning canvas).
// Reuses Tablet.dc.html verbatim except for the <main> editor pane.
// Usage: bun snapshots/canvas/tools/tablet-types.ts
import { readFileSync, writeFileSync } from "node:fs";

const DIR = "/home/laniina/projects/notes/snapshots/canvas/project";
// Per-surface settings: source board (sidebar + chrome reused verbatim), row height for the
// budget grid, and scale/offset of the planning-canvas content inside the pane.
type Cfg = { src: string; out: string; surface: string; rh: number; scale: number; ox: number; mmb: number; portrait?: boolean };
const CFGS: Cfg[] = [
  { src: "Tablet", out: "Tablet", surface: "Medium · iPad landscape", rh: 48, scale: 1, ox: 0, mmb: 16 },
  { src: "Main", out: "Desktop", surface: "Large · Desktop app", rh: 58, scale: 1.12, ox: 60, mmb: 16 },
  { src: "Android", out: "Android", surface: "Medium · Android tablet", rh: 50, scale: 1, ox: 24, mmb: 16 },
  { src: "Portrait", out: "Portrait", surface: "Medium · iPad portrait", rh: 60, scale: 1.2, ox: 60, mmb: 16, portrait: true },
];
let cfg: Cfg = CFGS[0];

const svg = (d: string, s = 18, w = 1.8, fill = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
const I = {
  table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14",
  board: "M4 4h16v16H4zM9 4v16M4 10h16",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  hist: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  warn: "M12 9v4M12 17h.01M10.3 4.3L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z",
  select: "M5 3l14 7-6 2-2 6z",
  note: "M5 4h14v11l-5 5H5zM14 20v-5h5",
  shape: "M4 4h9v9H4zM15 11a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z",
  conn: "M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 16c6 0 4-8 10-8",
  pen: "M4 20l4-1 11-11-3-3L5 16zM14 7l3 3",
  text: "M5 6V4h14v2M12 4v16M9 20h6",
  frame: "M7 3v18M17 3v18M3 7h18M3 17h18",
  sum: "M18 5H6l6 7-6 7h12",
  sort: "M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4",
  fmt: "M5 6V4h14v2M12 4v16M9 20h6",
};
const mono = "font-family:ui-monospace,'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums";
const money = (n: number) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US");
const icoBtn = (d: string, label: string, on = false, c = "#6B6458") =>
  `<button aria-label="${label}" style="width:36px;height:36px;border:0;border-radius:18px;display:grid;place-items:center;background:${on ? c : "transparent"};color:${on ? "#fff" : "#1C1C1E"}">${svg(d, 19, 1.9)}</button>`;

const mainOpen = () => `<!-- One quiet sheet of paper: no inner dividers -->
<main style="position:relative;isolation:isolate;contain:paint;flex:1;min-width:0;margin:${cfg.portrait ? "12px" : "12px 12px 12px 0"};display:flex;flex-direction:column;overflow:hidden;border-radius:12px;corner-shape:squircle;border:1px solid #E3DCCB;background:#FFFDF8">`;

function header(o: { icon: string; tint: string; ink: string; title: string; chip: string; meta: string; actions: string }) {
  return `<header style="height:60px;flex-shrink:0;box-sizing:border-box;padding:0 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EFEBE2"><div style="display:flex;align-items:center;gap:12px">${cfg.portrait ? icoBtn("M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 4v16", "Show library") : ""}<span style="width:32px;height:32px;border-radius:10px;corner-shape:squircle;display:grid;place-items:center;background:${o.tint};color:${o.ink}">${svg(o.icon, 18)}</span><h1 style="margin:0;font-size:17px;line-height:22px;font-weight:600">${o.title}</h1><span style="height:24px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;border-radius:12px;font-size:13px;font-weight:600;background:${o.tint};color:${o.ink}">${o.chip}</span><span style="display:inline-flex;align-items:center;gap:5px;font-size:13px;color:#6B6458">${svg(I.folder, 13, 0, "#D16988")}${o.meta}</span></div><div style="display:flex;align-items:center;gap:4px">${o.actions}</div></header>`;
}

// ───────────────────────── Budget sheet ─────────────────────────
function budgetMain() {
  const G = "#248A3D", GT = "#E6F1E8", R = "#C0392B";
  const rows: [string, number, number, string][] = [
    ["Rent", 1450, 1450, "#4B7BB5"],
    ["Groceries", 420, 318, "#248A3D"],
    ["Transport", 160, 92, "#7A5BB5"],
    ["Eating out", 200, 236, "#C0392B"],
    ["Subscriptions", 64, 64, "#B5731F"],
    ["Fun", 150, 70, "#D16988"],
    ["Savings", 300, 300, "#6B6458"],
  ];
  const plan = rows.reduce((a, r) => a + r[1], 0);
  const spent = rows.reduce((a, r) => a + r[2], 0);
  const left = plan - spent;
  const cell = (t: string, w: number, extra = "") => `<span style="width:${w}px;text-align:right;${mono};font-size:15px;${extra}">${t}</span>`;
  const colHead = `<div style="display:flex;align-items:center;height:32px;padding:0 0 0 36px;background:#F7F3EA;border-bottom:1px solid #E3DCCB;font-size:12px;font-weight:600;color:#6B6458"><span style="flex:1;padding-left:6px">Category</span><span style="width:96px;text-align:right">Plan</span><span style="width:96px;text-align:right">Spent</span><span style="width:96px;text-align:right">Left</span><span style="width:150px;padding-left:24px">Progress</span></div>`;
  const body = rows
    .map(([n, p, s, c], i) => {
      const l = p - s;
      const over = l < 0;
      const sel = i === 3;
      const pct = Math.min(100, Math.round((s / p) * 100));
      return `<div style="display:flex;align-items:center;height:${cfg.rh}px;border-bottom:1px solid #EFEBE2;${sel ? "background:#FBF3F1" : ""}"><span style="width:36px;text-align:center;font-size:11px;color:#9A9384">${i + 1}</span><span style="flex:1;padding-left:6px;display:flex;align-items:center;gap:10px;font-size:16px"><i style="width:10px;height:10px;border-radius:50%;background:${c}"></i>${n}</span>${cell(money(p), 96)}${cell(money(s), 96, sel ? `box-shadow:inset 0 0 0 2px ${G};height:${cfg.rh}px;line-height:${cfg.rh}px;box-sizing:border-box;padding-right:6px;background:#fff` : "")}${cell(l === 0 ? "—" : money(l), 96, `font-weight:${over ? 600 : 400};color:${over ? R : l === 0 ? "#9A9384" : G}`)}<span style="width:150px;padding-left:24px;box-sizing:border-box;padding-right:16px"><span style="display:block;height:6px;border-radius:3px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:${pct}%;height:100%;background:${over ? R : c}"></i></span></span></div>`;
    })
    .join("");
  const totalRow = `<div style="display:flex;align-items:center;height:52px;font-weight:700"><span style="width:36px;text-align:center;font-size:12px;color:#9A9384">Σ</span><span style="flex:1;padding-left:6px;font-size:16px">Total</span>${cell(money(plan), 96)}${cell(money(spent), 96)}${cell(money(left), 96, `color:${G}`)}<span style="width:150px"></span></div>`;
  const formula = `<div style="display:flex;align-items:center;gap:10px;padding:12px 16px 12px"><span style="height:30px;padding:0 10px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:600;background:${GT};color:${G}">C4</span><span style="flex:1;height:30px;border-radius:8px;background:#F3EFE6;display:flex;align-items:center;padding:0 12px;${mono};font-size:14px;color:#3A362F"><span style="color:${G};font-weight:600;margin-right:8px">fx</span>236</span>${["+ Row", "Sum", "Format", "Sort"].map((t) => `<span style="height:30px;padding:0 14px;border-radius:15px;display:inline-flex;align-items:center;font-size:13px;font-weight:600;background:#EFEBE2">${t}</span>`).join("")}</div>`;
  const sheet = `<div style="flex:1;min-width:0;display:flex;flex-direction:column">${formula}<div style="margin:0 16px;border:1px solid #E3DCCB;border-radius:14px;corner-shape:squircle;overflow:hidden;background:#FDFCF9">${colHead}${body}${totalRow}</div><div style="margin:12px 20px 0;display:flex;align-items:center;gap:8px;font-size:13px;color:${R}">${svg(I.warn, 15)}Eating out is $36 over plan · move $36 from Fun?<span style="margin-left:6px;height:26px;padding:0 12px;border-radius:13px;display:inline-flex;align-items:center;font-weight:600;background:#F8E6E2">Move</span></div></div>`;

  // donut of spending
  const R0 = 62, C0 = 2 * Math.PI * R0;
  let off = 0;
  const arcs = rows
    .map(([, , s, c]) => {
      const len = (s / spent) * C0;
      const seg = `<circle cx="80" cy="80" r="${R0}" fill="none" stroke="${c}" stroke-width="20" stroke-dasharray="${len - 2} ${C0 - len + 2}" stroke-dashoffset="${-off}"/>`;
      off += len;
      return seg;
    })
    .join("");
  const pct = Math.round((spent / plan) * 100);
  const fx = cfg.portrait ? "flex:1;min-width:0;" : "";
  const side = `<aside style="${cfg.portrait ? "flex-shrink:0;padding:12px 16px 0;display:flex;flex-direction:row;gap:12px" : "width:280px;flex-shrink:0;padding:12px 16px 16px 4px;display:flex;flex-direction:column;gap:12px"}">
<div style="${fx}border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:#FDFCF9;padding:16px"><div style="font-size:13px;color:#6B6458">Left to spend</div><div style="${mono};font-size:38px;line-height:44px;font-weight:600;letter-spacing:-.5px">${money(left)}</div><div style="margin-top:10px;height:8px;border-radius:4px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:${pct}%;height:100%;background:${G}"></i></div><div style="margin-top:6px;display:flex;justify-content:space-between;font-size:12px;color:#6B6458"><span>${money(spent)} spent</span><span>${pct}% of ${money(plan)}</span></div><div style="margin-top:12px;font-size:13px;line-height:18px;color:#6B6458">12 days to go · <b style="color:#1C1C1E">$18</b> a day</div></div>
<div style="${fx}border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:#FDFCF9;padding:16px"><div style="font-size:13px;font-weight:600;color:#6B6458;margin-bottom:8px">Where it went</div><div style="display:grid;place-items:center;position:relative"><svg width="160" height="160" viewBox="0 0 160 160" style="transform:rotate(-90deg)">${arcs}</svg><div style="position:absolute;text-align:center"><div style="${mono};font-size:20px;font-weight:600">${money(spent)}</div><div style="font-size:12px;color:#6B6458">spent</div></div></div><div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;font-size:12px;color:#3A362F">${rows.map(([n, , , c]) => `<span style="display:flex;align-items:center;gap:6px;white-space:nowrap"><i style="width:8px;height:8px;border-radius:50%;background:${c}"></i>${n}</span>`).join("")}</div></div>
</aside>`;
  const actions = icoBtn(I.hist, "History") + icoBtn(I.share, "Share") + icoBtn(I.more, "More");
  return (
    mainOpen() +
    header({ icon: I.table, tint: GT, ink: G, title: "December", chip: "Budget", meta: "Money · Edited today", actions }) +
    `<div style="flex:1;min-height:0;display:flex;${cfg.portrait ? "flex-direction:column;" : ""}overflow:hidden">${cfg.portrait ? side + sheet : sheet + side}</div>` +
    `</main>`
  );
}

// ───────────────────────── Planning canvas ─────────────────────────
function planMain() {
  const P = "#7A5BB5", PT = "#EEE8F6";
  const sticky = (x: number, y: number, w: number, bg: string, txt: string, tag?: string, sel = false) =>
    `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:12px 14px 14px;border-radius:14px;corner-shape:squircle;background:${bg};box-shadow:0 1px 0 rgba(40,30,0,.06),0 8px 18px rgba(40,30,0,.1);font-size:15px;line-height:20px;color:#3A362F;${sel ? `outline:2px solid ${P};outline-offset:3px` : ""}">${tag ? `<div style="font-size:11px;font-weight:700;letter-spacing:.3px;margin-bottom:4px;opacity:.7">${tag}</div>` : ""}${txt}</div>`;
  const frame = (x: number, y: number, w: number, h: number, label: string) =>
    `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:1.5px dashed ${P};border-radius:20px;background:rgba(122,91,181,.05)"><span style="position:absolute;left:14px;top:-12px;padding:0 8px;background:#FFFDF8;font-size:12px;font-weight:700;color:${P}">${label}</span></div>`;
  const dots = "background-image:radial-gradient(#D5CDBB 1.2px,transparent 1.2px);background-size:24px 24px;";
  // canvas area is the pane minus header(60): 860 x 722
  const canvas = `<div style="position:absolute;inset:0;${dots}"><div style="position:absolute;left:${cfg.ox}px;top:0;width:860px;height:722px;transform:scale(${cfg.scale});transform-origin:0 0">
${frame(84, 70, 300, 250, "Layout")}
${sticky(100, 96, 128, "#FBE9A8", "Island seats 4", "IDEA")}
${sticky(240, 90, 130, "#CFE6D4", "Move sink to window")}
${sticky(120, 214, 180, "#F9D3DC", "Pantry door clears fridge?", "OPEN", true)}
${frame(420, 150, 176, 240, "Budget")}
${sticky(436, 176, 144, "#D6E2F3", "Cabinets $9,400 · quote from Aldo")}
${sticky(436, 280, 144, "#FBE9A8", "Counter $4,100")}
${frame(100, 440, 420, 200, "Timeline")}
${sticky(120, 474, 120, "#CFE6D4", "Demo · wk 1")}
${sticky(258, 474, 130, "#CFE6D4", "Plumbing · wk 2")}
${sticky(406, 474, 90, "#CFE6D4", "Tile · wk 3")}
${sticky(230, 564, 180, "#F9D3DC", "Inspection · wk 4", "BLOCKER")}
<svg width="860" height="722" style="position:absolute;inset:0;pointer-events:none" fill="none" stroke="${P}" stroke-width="2" stroke-linecap="round"><path d="M370 124C400 124 400 200 436 200"/><path d="M210 272L210 380L180 474"/><path d="M240 504L258 504"/><path d="M388 504L406 504"/><path d="M323 530L323 564" stroke-dasharray="4 5"/></svg>
</div>
<div style="position:absolute;right:16px;${cfg.portrait ? "top:16px" : `bottom:${cfg.mmb}px`};width:140px;height:104px;border-radius:14px;background:#fff;border:1px solid #E3DCCB;box-shadow:0 2px 10px rgba(40,30,0,.1);overflow:hidden"><i style="position:absolute;left:14px;top:12px;width:46px;height:34px;border:1.5px solid ${P};border-radius:4px;background:rgba(122,91,181,.08)"></i><i style="position:absolute;left:82px;top:26px;width:34px;height:42px;border:1.5px solid #D8D0BF;border-radius:4px"></i><i style="position:absolute;left:24px;top:60px;width:60px;height:30px;border:1.5px solid #D8D0BF;border-radius:4px"></i><i style="position:absolute;left:6px;top:6px;width:70px;height:54px;border:2px solid ${P};border-radius:6px"></i></div>
</div>`;
  const rail = (d: string, on = false) => `<span style="width:44px;height:44px;border-radius:22px;display:grid;place-items:center;${on ? `background:${P};color:#fff` : "color:#1C1C1E"}">${svg(d, 21, 1.9)}</span>`;
  const toolRail = `<div style="position:absolute;left:16px;top:50%;transform:translateY(-50%);z-index:3;padding:6px;display:flex;flex-direction:column;border-radius:28px;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 8px 24px rgba(40,30,0,.14)">${rail(I.select, true)}${rail(I.note)}${rail(I.shape)}${rail(I.text)}${rail(I.conn)}${rail(I.pen)}${rail(I.frame)}</div>`;
  const row = (label: string, val: string) => `<div style="display:flex;align-items:center;justify-content:space-between;min-height:40px;font-size:14px"><span style="color:#6B6458">${label}</span><span style="font-weight:500">${val}</span></div>`;
  const inspector = `<aside style="${cfg.portrait ? "position:absolute;left:140px;right:16px;bottom:16px;z-index:3;display:flex;flex-direction:row;align-items:flex-start;gap:12px" : `position:absolute;right:16px;top:16px;bottom:${cfg.mmb + 132}px;width:232px;z-index:3;display:flex;flex-direction:column;gap:12px`}"><div style="${cfg.portrait ? "flex:1;min-width:0;" : ""}border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:rgba(253,252,249,.97);box-shadow:0 8px 24px rgba(40,30,0,.1);padding:14px 16px"><div style="font-size:13px;font-weight:700;color:${P};margin-bottom:6px">Sticky note · selected</div><div style="font-size:15px;line-height:20px;margin-bottom:10px">Pantry door clears fridge?</div><div style="display:flex;gap:8px;margin-bottom:6px">${["#FBE9A8", "#CFE6D4", "#F9D3DC", "#D6E2F3"].map((c, i) => `<i style="width:26px;height:26px;border-radius:50%;background:${c};${i === 2 ? `box-shadow:0 0 0 2px #fff,0 0 0 4px ${P}` : "box-shadow:0 0 0 .5px rgba(40,30,0,.2)"}"></i>`).join("")}</div><div style="border-top:1px solid #EFEBE2;margin-top:10px">${row("Tag", "OPEN")}<div style="border-top:1px solid #EFEBE2"></div>${row("Assigned", "Dana")}<div style="border-top:1px solid #EFEBE2"></div>${row("Linked", "2 notes")}</div></div><div style="${cfg.portrait ? "flex:1;min-width:0;" : ""}border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:rgba(253,252,249,.97);padding:12px 16px;font-size:13px;line-height:18px;color:#6B6458"><b style="color:#1C1C1E;font-size:14px">3 open · 1 blocker</b><br>Layout and Timeline frames are linked to this note's checklist.</div></aside>`;
  const zoom = `<div style="position:absolute;left:16px;bottom:16px;z-index:3;height:36px;padding:0 8px 0 14px;display:flex;align-items:center;gap:8px;border-radius:18px;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08);font-size:13px;font-weight:600;${mono}">${svg(I.minus, 14, 2.2)}<span style="min-width:40px;text-align:center">62%</span>${svg(I.plus, 14, 2.2)}</div>`;
  const actions = `<span style="display:flex;margin-right:6px">${["#E8EEF6", "#F9D3DC", "#CFE6D4"].map((c, i) => `<span style="width:28px;height:28px;border-radius:50%;background:${c};border:2px solid #FFFDF8;margin-left:${i ? -8 : 0}px;display:grid;place-items:center;font-size:11px;font-weight:700">${"LDA"[i]}</span>`).join("")}</span>` + icoBtn(I.share, "Share") + icoBtn(I.more, "More");
  return (
    mainOpen() +
    header({ icon: I.board, tint: PT, ink: P, title: "Kitchen plan", chip: "Canvas", meta: "Home · 3 people", actions }) +
    `<div style="flex:1;min-height:0;position:relative;overflow:hidden">${canvas}${toolRail}${inspector}${zoom}</div>` +
    `</main>`
  );
}

// ───────────────────────── Spreadsheet ─────────────────────────
function sheetMain() {
  const G = "#248A3D", GT = "#E6F1E8";
  const cols = ["A", "B", "C", "D", "E", "F"];
  const data: string[][] = [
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
  const colW = (i: number) => (i === 0 ? "flex:1.6;" : "flex:1;");
  const head = `<div style="display:flex;height:30px;background:#EFEBE2;border-bottom:1px solid #D9D2C1"><span style="width:40px;border-right:1px solid #D9D2C1"></span>${cols.map((c, i) => `<span style="${colW(i)}min-width:0;display:grid;place-items:center;font-size:12px;font-weight:600;border-right:1px solid #D9D2C1;${i >= 1 && i <= 4 ? `background:#DCEBDF;color:${G}` : "color:#6B6458"}">${c}</span>`).join("")}</div>`;
  const body = data.map((r, ri) => {
    const sel = ri === 4;
    return `<div style="display:flex;height:${cfg.rh - 8}px;border-bottom:1px solid #EFEBE2;background:${ri === 0 ? "#F7F3EA" : "#FFFDF8"}"><span style="width:40px;flex-shrink:0;display:grid;place-items:center;font-size:12px;color:${sel ? G : "#9A9384"};background:${sel ? "#DCEBDF" : "#EFEBE2"};border-right:1px solid #D9D2C1">${ri + 1}</span>${r.map((cell, ci) => {
      const num = ci > 0 && ri > 0;
      const inSel = sel && ci >= 1 && ci <= 4;
      const active = sel && ci === 1;
      return `<span style="${colW(ci)}min-width:0;box-sizing:border-box;display:flex;align-items:center;justify-content:${num ? "flex-end" : "flex-start"};padding:0 12px;font-size:15px;${num ? mono + ";" : ""}font-weight:${bold.has(ri) ? 600 : 400};color:${ri === 9 && ci > 0 ? G : "#1C1C1E"};border-right:1px solid #EFEBE2;${inSel ? "background:rgba(36,138,61,.12);" : ""}${active ? `box-shadow:inset 0 0 0 2px ${G};background:#fff;` : ""}">${cell}</span>`;
    }).join("")}</div>`;
  }).join("");
  const toolbar = `<div style="display:flex;align-items:center;gap:10px;padding:12px 16px"><span style="height:30px;padding:0 10px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:600;background:${GT};color:${G};${mono}">B5:E5</span><span style="flex:1;height:30px;border-radius:8px;background:#F3EFE6;display:flex;align-items:center;padding:0 12px;${mono};font-size:14px"><span style="color:${G};font-weight:600;margin-right:8px">fx</span>=SUM(B2:B4)</span>${[["Σ", "Sum"], ["Aa", "Format"], ["↕", "Sort"], ["▽", "Filter"]].map(([g, t]) => `<span style="height:30px;padding:0 14px;border-radius:15px;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;background:#EFEBE2"><span style="color:${G}">${g}</span>${t}</span>`).join("")}</div>`;
  const grid = `<div style="margin:0 16px;border:1px solid #D9D2C1;border-radius:12px;corner-shape:squircle;overflow:hidden;background:#FFFDF8">${head}${body}</div>`;
  const status = `<div style="margin:12px 16px 0;height:34px;display:flex;align-items:center;gap:20px;padding:0 16px;border-radius:17px;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset;font-size:13px;color:#6B6458">${[["Sum", "30,590"], ["Average", "7,648"], ["Count", "4"]].map(([a, b]) => `<span>${a} <b style="color:#1C1C1E;${mono}">${b}</b></span>`).join("")}</div>`;
  const bars = [6250, 6820, 8180, 9340];
  const side = `<aside style="${cfg.portrait ? "padding:12px 16px 0;display:flex;gap:12px" : "width:280px;flex-shrink:0;padding:12px 16px 16px 4px;display:flex;flex-direction:column;gap:12px"}">
<div style="${cfg.portrait ? "flex:1;" : ""}border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:#FDFCF9;padding:16px"><div style="font-size:13px;font-weight:600;color:#6B6458">Revenue by quarter</div><div style="margin-top:10px;display:flex;align-items:flex-end;gap:10px;height:120px">${bars.map((b, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><i style="display:block;width:100%;height:${Math.round((b / 9340) * 92)}px;border-radius:8px 8px 2px 2px;background:${i === 3 ? G : "rgba(36,138,61,.4)"}"></i><span style="font-size:11px;color:#6B6458">Q${i + 1}</span></div>`).join("")}</div></div>
<div style="${cfg.portrait ? "flex:1;" : ""}border:1px solid #E3DCCB;border-radius:20px;corner-shape:squircle;background:#FDFCF9;padding:16px"><div style="font-size:13px;font-weight:600;color:#6B6458;margin-bottom:6px">Number format</div>${[["Category", "Number"], ["Decimals", "0"], ["Separator", "1,000"], ["Negative", "−1,000"]].map(([a, b], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}display:flex;justify-content:space-between;min-height:38px;align-items:center;font-size:14px"><span style="color:#6B6458">${a}</span><span style="font-weight:500">${b}</span></div>`).join("")}</div>
</aside>`;
  const tabs = `<div style="flex-shrink:0;height:44px;padding:0 16px;display:flex;align-items:center;gap:8px;border-top:1px solid #EFEBE2;background:#FDFCF9"><span style="height:30px;padding:0 14px;border-radius:15px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;background:${GT};color:${G}">Revenue</span><span style="height:30px;padding:0 14px;display:inline-flex;align-items:center;font-size:14px;color:#6B6458">Costs</span><span style="height:30px;padding:0 14px;display:inline-flex;align-items:center;font-size:14px;color:#6B6458">Summary</span><span style="width:30px;height:30px;border-radius:15px;display:grid;place-items:center;color:#6B6458">${svg(I.plus, 16, 2)}</span></div>`;
  const left = `<div style="flex:1;min-width:0;display:flex;flex-direction:column">${toolbar}${grid}${status}</div>`;
  const actions = icoBtn(I.hist, "History") + icoBtn(I.share, "Share") + icoBtn(I.more, "More");
  return (
    mainOpen() +
    header({ icon: I.table, tint: GT, ink: G, title: "Q4 forecast", chip: "Sheet", meta: "Work · Edited today", actions }) +
    `<div style="flex:1;min-height:0;display:flex;${cfg.portrait ? "flex-direction:column;" : ""}overflow:hidden">${cfg.portrait ? side + left : left + side}</div>` +
    tabs +
    `</main>`
  );
}

function out(file: string, title: string, main: string, src: string) {
  const base = readFileSync(`${DIR}/${src}.dc.html`, "utf8");
  const m0 = base.indexOf("<!-- One quiet sheet of paper");
  const m1 = base.indexOf("</main>") + "</main>".length;
  if (m0 < 0 || m1 < m0) throw new Error(`main pane not found in ${src}.dc.html`);
  let s = (base.slice(0, m0) + main + base.slice(m1)).replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  // Main.dc.html stages an open row menu after </main>; drop it (keep the root's closing div).
  // Android's editor board stages a floating "New note" button; these note-type screens have their own primary actions.
  s = s.replace(/<button aria-label="New note" style="position: absolute[^\n]*<\/button>\n?/, "");
  const mi = s.indexOf("<!-- Row menu");
  if (mi >= 0) s = s.slice(0, mi) + "</div>\n" + s.slice(s.indexOf("</x-dc>"));
  writeFileSync(`${DIR}/${file}`, s);
}
const wrote: string[] = [];
for (const c of CFGS) {
  cfg = c;
  for (const [suffix, label, build] of [["Budget", "Budget sheet", budgetMain], ["Plan", "Planning canvas", planMain], ["Sheet", "Spreadsheet", sheetMain]] as const) {
    const f = `${c.out}${suffix}.dc.html`;
    out(f, `${c.surface} · ${label}`, build(), c.src);
    wrote.push(f);
  }
}
console.log("wrote", wrote.join(", "));
