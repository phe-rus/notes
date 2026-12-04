// Generates the four "note type" showcase boards (budget, tax, plan canvas, birthday).
// Usage: bun snapshots/canvas/tools/showcase.ts
import { writeFileSync } from "node:fs";

const OUT = "/home/laniina/projects/notes/snapshots/canvas/project";
const svg = (d: string, s = 20, w = 1.8, fill = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
const I = {
  back: "M15 6l-6 6 6 6",
  hist: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  plus: "M12 5v14M5 12h14",
  check: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8.5 12.5l2.5 2.5 4.5-5",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5",
  clip: "M21 12l-8.5 8.5a5 5 0 0 1-7-7L14 5a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 8",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0",
  gift: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  cake: "M4 20h16M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M8 12V9M12 12V8M16 12V9M8 6.5v.01M12 5.5v.01M16 6.5v.01",
  users: "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  board: "M4 4h16v16H4zM9 4v16M4 10h16",
  select: "M5 3l14 7-6 2-2 6z",
  note: "M5 4h14v11l-5 5H5zM14 20v-5h5",
  shape: "M4 4h9v9H4zM15 11a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z",
  pen: "M4 20l4-1 11-11-3-3L5 16zM14 7l3 3",
  conn: "M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 16c6 0 4-8 10-8",
  chevR: "M9 6l6 6-6 6",
  minus: "M5 12h14",
};

const circ = (bg: string) =>
  `width:44px;height:44px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:${bg};color:#1C1C1E;box-shadow:0 0 0 0.5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)`;

function topBar() {
  const cell = (d: string, w = 1.9) => `<span style="width:44px;height:40px;display:grid;place-items:center">${svg(d, 20, w)}</span>`;
  return `<div style="height:60px;padding:14px 16px 0;display:flex;align-items:center;justify-content:space-between"><button aria-label="Back" style="${circ("rgba(253,252,249,.92)")}">${svg(I.back)}</button><div style="height:44px;box-sizing:border-box;padding:0 6px;display:flex;align-items:center;border-radius:22px;background:rgba(253,252,249,.92);box-shadow:0 0 0 0.5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)">${cell(I.hist)}${cell(I.share)}${cell(I.more, 3)}</div></div>`;
}

function header(o: { icon: string; tint: string; ink: string; title: string; chip: string; chipIcon: string; folder: string; meta: string }) {
  return `<div style="padding:18px 20px 0;display:flex;gap:14px;align-items:center"><span style="width:56px;height:56px;flex-shrink:0;border-radius:17px;corner-shape:squircle;display:grid;place-items:center;background:${o.tint};color:${o.ink}">${svg(o.icon, 28)}</span><div style="min-width:0"><div style="font-size:28px;line-height:33px;font-weight:700;letter-spacing:-.4px">${o.title}</div><div style="margin-top:5px;display:flex;gap:6px;align-items:center"><span style="height:24px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;border-radius:12px;font-size:13px;font-weight:600;background:${o.tint};color:${o.ink}">${svg(o.chipIcon, 12, 2.2)}${o.chip}</span><span style="display:inline-flex;align-items:center;gap:5px;font-size:13px;color:#6B6458">${svg(I.folder, 13, 0, "#D16988")}${o.folder} · ${o.meta}</span></div></div></div>`;
}

const card = (inner: string, mt = 14, extra = "") =>
  `<div style="margin:${mt}px 16px 0;border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB;${extra}">${inner}</div>`;

function page(title: string, body: string, bottom = "", scroll = true) {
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
${topBar()}
<div style="position:absolute;left:0;right:0;top:60px;bottom:0;overflow:hidden">${body}</div>
${scroll ? `<div style="position:absolute;left:0;right:0;bottom:0;height:120px;z-index:5;pointer-events:none;background:linear-gradient(rgba(243,239,230,0),#F3EFE6 70%)"></div>` : ""}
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

const mono = "font-family:ui-monospace,'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums";
const money = (n: number) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US");

// ───────────────────────── 1. Budget (spreadsheet) ─────────────────────────
function budget() {
  const G = "#248A3D", GT = "#E6F1E8", R = "#C0392B";
  const rows: [string, number, number][] = [
    ["Rent", 1450, 1450],
    ["Groceries", 420, 318],
    ["Transport", 160, 92],
    ["Eating out", 200, 236],
    ["Subscriptions", 64, 64],
    ["Fun", 150, 70],
    ["Savings", 300, 300],
  ];
  const plan = rows.reduce((a, r) => a + r[1], 0);
  const spent = rows.reduce((a, r) => a + r[2], 0);
  const left = plan - spent;
  const pct = Math.round((spent / plan) * 100);
  const col = (w: string, align = "right") => `width:${w};text-align:${align}`;
  const head = `<div style="display:flex;height:30px;align-items:center;background:#EFEBE2;border-bottom:1px solid #E3DCCB;font-size:12px;font-weight:600;color:#6B6458"><span style="width:28px"></span><span style="flex:1;padding-left:6px">Category</span><span style="${col("68px")}">Plan</span><span style="${col("68px")}">Spent</span><span style="${col("72px")};padding-right:12px">Left</span></div>`;
  const body = rows
    .map(([n, p, s], i) => {
      const l = p - s;
      const sel = i === 3;
      const cell = (txt: string, w: string, c = "#1C1C1E", extra = "") => `<span style="${col(w)};${mono};font-size:15px;color:${c};${extra}">${txt}</span>`;
      return `<div style="display:flex;height:42px;align-items:center;border-bottom:1px solid #EFEBE2;${sel ? "background:#FBF3F1" : ""}"><span style="width:28px;text-align:center;font-size:11px;color:#9A9384">${i + 1}</span><span style="flex:1;padding-left:6px;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${n}</span>${cell(money(p), "68px")}${cell(money(s), "68px", "#1C1C1E", sel ? `box-shadow:inset 0 0 0 2px ${G};height:42px;line-height:42px;box-sizing:border-box;padding-right:4px;margin-right:0;background:#fff` : "")}<span style="${col("72px")};${mono};font-size:15px;font-weight:${l < 0 ? 600 : 400};color:${l < 0 ? R : l === 0 ? "#9A9384" : G};padding-right:12px">${l === 0 ? "—" : money(l)}</span></div>`;
    })
    .join("");
  const total = `<div style="display:flex;height:46px;align-items:center;background:#FDFCF9;font-weight:700"><span style="width:28px;text-align:center;font-size:11px;color:#9A9384">Σ</span><span style="flex:1;padding-left:6px;font-size:16px">Total</span><span style="${col("68px")};${mono};font-size:15px">${money(plan)}</span><span style="${col("68px")};${mono};font-size:15px">${money(spent)}</span><span style="${col("72px")};${mono};font-size:15px;color:${G};padding-right:12px">${money(left)}</span></div>`;
  const summary = card(
    `<div style="padding:14px 16px 16px"><div style="display:flex;align-items:flex-end;justify-content:space-between"><div><div style="font-size:13px;line-height:17px;color:#6B6458">Left to spend</div><div style="margin-top:2px;${mono};font-size:34px;line-height:40px;font-weight:600;letter-spacing:-.5px">${money(left)}</div></div><div style="text-align:right;font-size:13px;line-height:18px;color:#6B6458">12 days to go<br><span style="color:#1C1C1E;font-weight:600">${money(Math.round(left / 12))}</span> a day</div></div><div style="margin-top:12px;height:8px;border-radius:4px;background:#E3DCCB;overflow:hidden"><div style="width:${pct}%;height:100%;border-radius:4px;background:${G}"></div></div><div style="margin-top:6px;display:flex;justify-content:space-between;font-size:12px;color:#6B6458"><span>${money(spent)} spent</span><span>${pct}% of ${money(plan)}</span></div></div>`,
    14
  );
  const warn = `<div style="margin:12px 20px 0;display:flex;align-items:center;gap:8px;font-size:13px;line-height:18px;color:${R}">${svg("M12 9v4M12 17h.01M10.3 4.3L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z", 15)}Eating out is $36 over plan</div>`;
  const sheet = card(head + body + total, 10);
  const bottom = `<div style="position:absolute;left:0;right:0;bottom:0;z-index:6;background:rgba(253,252,249,.97);border-top:1px solid #E3DCCB;padding:10px 16px 28px"><div style="display:flex;align-items:center;gap:10px"><span style="width:34px;height:30px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:600;background:${GT};color:${G}">C4</span><span style="flex:1;height:30px;border-radius:8px;background:#F3EFE6;display:flex;align-items:center;padding:0 10px;${mono};font-size:14px;color:#3A362F"><span style="color:${G};font-weight:600;margin-right:6px">fx</span>236</span><button aria-label="Add row" style="width:36px;height:36px;border:0;border-radius:50%;display:grid;place-items:center;background:${G};color:#fff">${svg(I.plus, 18, 2.2)}</button></div><div style="margin-top:10px;display:flex;gap:8px">${["+ Row", "Sum", "Format", "Sort"].map((t) => `<span style="height:32px;padding:0 14px;border-radius:16px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;background:#EFEBE2">${t}</span>`).join("")}</div></div>`;
  return page(
    "Compact · Phone · Budget sheet",
    header({ icon: I.table, tint: GT, ink: G, title: "December", chip: "Budget", chipIcon: I.table, folder: "Money", meta: "Edited today" }) + summary + warn + sheet,
    bottom,
    false
  );
}

// ───────────────────────── 2. Tax entry (guided form) ─────────────────────────
function tax() {
  const A = "#B5731F", AT = "#F6ECD9", G = "#248A3D";
  const field = (label: string, val: string, opts: { help?: string; focus?: boolean; mono?: boolean } = {}) =>
    `<div style="padding:10px 16px 11px;${opts.focus ? "box-shadow:inset 0 0 0 2px " + A + ";border-radius:14px;margin:4px;background:#fff" : ""}"><div style="font-size:13px;line-height:17px;color:#6B6458">${label}</div><div style="margin-top:2px;font-size:19px;line-height:26px;${opts.mono ? mono : ""}">${val}${opts.focus ? `<span style="display:inline-block;width:2px;height:22px;background:${A};vertical-align:-4px;margin-left:1px"></span>` : ""}</div>${opts.help ? `<div style="margin-top:2px;font-size:12px;line-height:16px;color:#6B6458">${opts.help}</div>` : ""}</div>`;
  const div = `<div style="border-top:1px solid #EFEBE2"></div>`;
  const steps = ["About you", "Household", "Income", "Deductions", "Credits", "Review"];
  const stepper = `<div style="margin:16px 20px 0"><div style="display:flex;gap:4px">${steps.map((_, i) => `<span style="flex:1;height:4px;border-radius:2px;background:${i < 2 ? G : i === 2 ? A : "#E3DCCB"}"></span>`).join("")}</div><div style="margin-top:8px;display:flex;justify-content:space-between;font-size:13px;line-height:18px"><span style="font-weight:600">Step 3 of 6 · Income</span><span style="color:#6B6458">Saved on this device</span></div></div>`;
  const docs = card(
    [
      ["W-2 · Northwind Ltd", "Imported · 2 pages", true],
      ["1099-INT · Lumen Bank", "Imported · 1 page", true],
      ["1099-NEC · Freelance", "Needs a scan", false],
    ]
      .map(
        ([t, s, ok], i) =>
          `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}min-height:54px;display:flex;align-items:center;gap:12px;padding:0 16px"><span style="display:flex;color:${ok ? G : A}">${svg(ok ? I.check : I.clip, 22)}</span><div style="flex:1;min-width:0"><div style="font-size:16px;line-height:21px">${t}</div><div style="font-size:13px;line-height:17px;color:#6B6458">${s}</div></div>${ok ? "" : `<span style="height:30px;padding:0 12px;border-radius:15px;display:inline-flex;align-items:center;font-size:13px;font-weight:600;background:${AT};color:${A}">Scan</span>`}</div>`
      )
      .join(""),
    14
  );
  const form = card(
    field("Employer", "Northwind Ltd") +
      div +
      `<div style="display:flex">${`<div style="flex:1">${field("Wages (box 1)", "$62,400", { mono: true })}</div><div style="width:1px;background:#EFEBE2"></div><div style="flex:1">${field("Tax withheld (box 2)", "$8,912", { mono: true, focus: true })}</div>`}</div>` +
      div +
      field("State wages", "$62,400", { mono: true, help: "Matches box 1 · autofilled from your W-2" }),
    14
  );
  const est = card(
    `<div style="padding:12px 16px;display:flex;align-items:center;gap:12px"><div style="flex:1"><div style="font-size:13px;line-height:17px;color:#6B6458">Estimated refund so far</div><div style="${mono};font-size:26px;line-height:32px;font-weight:600;color:${G}">$1,240</div></div><span style="font-size:12px;line-height:16px;color:#6B6458;text-align:right">Updates as<br>you fill in</span></div>`,
    14
  );
  const bottom = `<div style="position:absolute;left:16px;right:16px;bottom:24px;z-index:6;display:flex;gap:10px"><button style="width:48px;height:48px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(253,252,249,.96);color:#1C1C1E;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 6px 20px rgba(40,30,0,.1)">${svg(I.back)}</button><button style="flex:1;height:48px;border:0;border-radius:24px;font-size:17px;font-weight:600;background:${A};color:#fff;box-shadow:0 6px 20px rgba(181,115,31,.35)">Continue to deductions</button></div>`;
  return page(
    "Compact · Phone · Tax entry",
    header({ icon: I.receipt, tint: AT, ink: A, title: "2026 return", chip: "Tax", chipIcon: I.receipt, folder: "Money", meta: "Due Apr 15" }) + stepper + docs + form + est,
    bottom
  );
}

// ───────────────────────── 3. Plan (infinite canvas) ─────────────────────────
function plan() {
  const P = "#7A5BB5", PT = "#EEE8F6";
  const sticky = (x: number, y: number, w: number, bg: string, txt: string, tag?: string) =>
    `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:10px 12px 12px;border-radius:12px;corner-shape:squircle;background:${bg};box-shadow:0 1px 0 rgba(40,30,0,.06),0 6px 14px rgba(40,30,0,.1);font-size:14px;line-height:19px;color:#3A362F">${tag ? `<div style="font-size:11px;font-weight:700;letter-spacing:.3px;margin-bottom:3px;opacity:.7">${tag}</div>` : ""}${txt}</div>`;
  const frame = (x: number, y: number, w: number, h: number, label: string) =>
    `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:1.5px dashed ${P};border-radius:18px;background:rgba(122,91,181,.05)"><span style="position:absolute;left:12px;top:-11px;padding:0 8px;background:#F3EFE6;font-size:12px;font-weight:700;color:${P}">${label}</span></div>`;
  const dots = `background-image:radial-gradient(#D5CDBB 1.2px,transparent 1.2px);background-size:22px 22px;`;
  const canvas = `<div style="position:absolute;inset:0;${dots}">
${frame(16, 100, 224, 206, "Layout")}
${sticky(28, 120, 98, "#FBE9A8", "Island seats 4", "IDEA")}
${sticky(136, 112, 96, "#CFE6D4", "Move sink to window")}
${sticky(40, 214, 124, "#F9D3DC", "Pantry door clears fridge?", "OPEN")}
${frame(256, 196, 124, 172, "Budget")}
${sticky(266, 216, 104, "#D6E2F3", "Cabinets $9,400 · quote from Aldo")}
${sticky(266, 298, 104, "#FBE9A8", "Counter $4,100")}
${frame(40, 396, 312, 150, "Timeline")}
${sticky(54, 418, 90, "#CFE6D4", "Demo · wk 1")}
${sticky(158, 418, 100, "#CFE6D4", "Plumbing · wk 2")}
${sticky(130, 476, 124, "#F9D3DC", "Inspection · wk 4", "BLOCKER")}
<svg width="393" height="760" style="position:absolute;inset:0;pointer-events:none" fill="none" stroke="${P}" stroke-width="2" stroke-linecap="round"><path d="M232 138C250 138 244 250 266 250"/><path d="M102 270L102 418"/><path d="M144 440L158 440"/><path d="M208 468C208 478 200 480 192 484" stroke-dasharray="4 5"/></svg>
<div style="position:absolute;left:304px;top:104px;width:76px;height:64px;border-radius:14px;background:#fff;border:1px solid #E3DCCB;box-shadow:0 2px 8px rgba(40,30,0,.1);overflow:hidden"><i style="position:absolute;left:8px;top:8px;width:30px;height:22px;border:1.5px solid ${P};border-radius:4px;background:rgba(122,91,181,.08)"></i><i style="position:absolute;left:42px;top:24px;width:24px;height:30px;border:1.5px solid #D8D0BF;border-radius:4px"></i><i style="position:absolute;left:12px;top:38px;width:34px;height:16px;border:1.5px solid #D8D0BF;border-radius:4px"></i></div>
</div>`;
  const tool = (d: string, on = false) => `<span style="width:44px;height:44px;border-radius:22px;display:grid;place-items:center;${on ? `background:${P};color:#fff` : "color:#1C1C1E"}">${svg(d, 21, 1.9)}</span>`;
  const bottom = `<div style="position:absolute;left:0;right:0;bottom:28px;z-index:6;display:flex;justify-content:center;gap:10px;align-items:center"><div style="height:52px;padding:0 6px;display:flex;align-items:center;border-radius:26px;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 8px 24px rgba(40,30,0,.14)">${tool(I.select, true)}${tool(I.note)}${tool(I.shape)}${tool(I.conn)}${tool(I.pen)}</div></div>
<div style="position:absolute;left:16px;bottom:96px;z-index:6;height:34px;padding:0 6px 0 12px;display:flex;align-items:center;gap:6px;border-radius:17px;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08);font-size:13px;font-weight:600;${mono}">${svg(I.minus, 14, 2.2)}<span style="min-width:34px;text-align:center">62%</span>${svg(I.plus, 14, 2.2)}</div>`;
  return page(
    "Compact · Phone · Planning canvas",
    header({ icon: I.board, tint: PT, ink: P, title: "Kitchen plan", chip: "Canvas", chipIcon: I.board, folder: "Home", meta: "3 people" }) + `<div style="position:absolute;left:0;right:0;top:78px;bottom:0;overflow:hidden">${canvas}</div>`,
    bottom,
    false
  );
}

// ───────────────────────── 4. Birthday (date note) ─────────────────────────
function birthday() {
  const K = "#D16988", KT = "#F8E6EC";
  const hero = card(
    `<div style="padding:18px 18px 16px;background:linear-gradient(160deg,${KT},#FDFCF9 70%)"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div style="font-size:13px;line-height:17px;color:#6B6458">Turning</div><div style="font-size:64px;line-height:64px;font-weight:700;letter-spacing:-2px;color:${K}">7</div></div><div style="text-align:right"><div style="${mono};font-size:34px;line-height:38px;font-weight:600">12</div><div style="font-size:13px;line-height:17px;color:#6B6458">days to go</div></div></div><div style="margin-top:14px;display:flex;align-items:center;gap:8px;font-size:15px;line-height:20px">${svg("M5 5h14v15H5zM5 10h14M9 3v4M15 3v4", 17)}Saturday, December 16 · 2:00 pm</div><div style="margin-top:6px;display:flex;align-items:center;gap:8px;font-size:15px;line-height:20px;color:#3A362F">${svg("M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", 17)}Bounce Park, Hall B</div></div>`,
    14
  );
  const gift = (t: string, sub: string, state: "done" | "open" | "idea") => {
    const c = state === "done" ? "#248A3D" : state === "open" ? K : "#9A9384";
    const ico = state === "done" ? I.check : "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z";
    return `<div style="min-height:52px;display:flex;align-items:center;gap:12px;padding:0 16px"><span style="display:flex;color:${c}">${svg(ico, 22)}</span><div style="flex:1;min-width:0"><div style="font-size:16px;line-height:21px;${state === "done" ? "color:#9A9384;text-decoration:line-through" : ""}">${t}</div><div style="font-size:13px;line-height:17px;color:#6B6458">${sub}</div></div></div>`;
  };
  const sect = (label: string, icon: string, inner: string, trailing = "") =>
    `<div style="margin:18px 20px 0;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;letter-spacing:.2px;color:#6B6458">${svg(icon, 15)}${label}<span style="flex:1"></span><span style="font-weight:600;color:${K}">${trailing}</span></div>` + card(inner, 8);
  const rows = (items: string[]) => items.map((h, i) => (i ? `<div style="border-top:1px solid #EFEBE2">${h}</div>` : h)).join("");
  const ideas = sect(
    "Gifts",
    I.gift,
    rows([gift("Lego Technic set", "$54 · bought, wrapped", "done"), gift("Space-themed backpack", "Ask Dana before ordering", "open"), gift("Telescope for kids", "Idea · from Dad", "idea")]),
    "2 of 3"
  );
  const guests = sect(
    "Guests",
    I.users,
    `<div style="padding:12px 16px;display:flex;align-items:center;gap:12px"><span style="display:flex">${["#E8EEF6", "#F9D3DC", "#CFE6D4", "#FBE9A8"].map((c, i) => `<span style="width:32px;height:32px;border-radius:50%;background:${c};border:2px solid #FDFCF9;margin-left:${i ? -10 : 0}px;display:grid;place-items:center;font-size:12px;font-weight:700;color:#3A362F">${"MJLA"[i]}</span>`).join("")}</span><div style="flex:1"><div style="font-size:16px;line-height:21px">14 coming · 3 maybe</div><div style="font-size:13px;line-height:17px;color:#6B6458">Cake covers 20</div></div>${svg(I.chevR, 18)}</div>`,
    "Manage"
  );
  const remind = card(
    `<div style="min-height:52px;display:flex;align-items:center;gap:12px;padding:0 16px"><span style="display:flex;color:${K}">${svg(I.bell, 22)}</span><div style="flex:1"><div style="font-size:16px;line-height:21px">Remind me</div><div style="font-size:13px;line-height:17px;color:#6B6458">1 week, 1 day before · every year</div></div><span style="width:51px;height:31px;border-radius:16px;background:${K};position:relative"><i style="position:absolute;right:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)"></i></span></div>`,
    14
  );
  const bottom = `<div style="position:absolute;left:16px;right:16px;bottom:24px;z-index:6;display:flex;gap:10px;align-items:center"><button style="flex:1;height:48px;border:0;border-radius:24px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:17px;font-weight:600;background:${K};color:#fff;box-shadow:0 6px 20px rgba(209,105,136,.35)">${svg(I.plus, 20, 2)}Add gift idea</button><button aria-label="Share" style="width:48px;height:48px;flex-shrink:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(253,252,249,.96);color:#1C1C1E;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 6px 20px rgba(40,30,0,.1)">${svg(I.share)}</button></div>`;
  return page(
    "Compact · Phone · Birthday",
    header({ icon: I.cake, tint: KT, ink: K, title: "Maya's birthday", chip: "Date", chipIcon: I.cake, folder: "Family", meta: "Yearly" }) + hero + ideas + guests + remind,
    bottom
  );
}

const boards: Record<string, string> = {
  "PhoneNoteBudget.dc.html": budget(),
  "PhoneNoteTax.dc.html": tax(),
  "PhoneNotePlan.dc.html": plan(),
  "PhoneNoteBirthday.dc.html": birthday(),
};
for (const [f, html] of Object.entries(boards)) writeFileSync(`${OUT}/${f}`, html);
console.log("wrote", Object.keys(boards).join(", "));
