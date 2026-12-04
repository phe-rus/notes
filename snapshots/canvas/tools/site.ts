// Website boards: marketing landing page + public Apple-Books-style book pages, desktop (1440) and mobile (393).
// Usage: bun snapshots/canvas/tools/site.ts  (then register in canvas.json, normalize, reorg)
import { writeFileSync, readFileSync } from "node:fs";
const OUT = "/home/laniina/projects/notes/snapshots/canvas/project";

const svg = (d: string, s = 20, w = 1.8, fill = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="${d}"/></svg>`;
const I = {
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M9.5 13h5M9.5 16.5h5", table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z", board: "M4 4h16v16H4zM9 4v16M4 10h16",
  cake: "M4 20h16M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M8 12V9M12 12V8M16 12V9", pen: "M4 20l4-1 11-11-3-3L5 16zM14 7l3 3",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  check: "M5 12l5 5 9-10", book: "M6 4h11a1 1 0 0 1 1 1v14H7a2 2 0 0 0-2 2V5a1 1 0 0 1 1-1zM5 19a2 2 0 0 1 2-2h11",
  play: "M8 5l11 7-11 7z", headphones: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z", chev: "M9 6l6 6-6 6", menu: "M4 7h16M4 12h16M4 17h16",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", device: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 19h2",
  key: "M14 10a4 4 0 1 1-3.5-4M10.5 9.5L3 17v3h3v-2h2v-2h2l2-2", share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7",
  comment: "M4 5h16v11H9l-5 4z", heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z", list: "M4 7h16M4 12h16M4 17h10",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0", cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", aa: "M3 18l5-12 5 12M5 14h6M15 18l3.5-8 3.5 8M16.5 15h4",
  plus: "M12 5v14M5 12h14", back: "M15 6l-6 6 6 6",
  apple: "M16 3c0 2-1.5 3.5-3.5 3.5C12.5 4.5 14 3 16 3zM12 8c1.5 0 2.5.8 4 .8 1.3 0 2.5-.6 3.5-.6-1.7 1.4-2.5 3-2.5 5 0 2.5 1.5 4 3 4.6-.8 2.2-2.2 4.2-4 4.2-1.3 0-1.8-.8-3.5-.8s-2.2.8-3.5.8c-2.5 0-5-4.5-5-8.2C3 9.6 5 8 7 8c1.5 0 2.5.9 5 0z",
};
const T = {
  note: { tint: "#EFEBE2", ink: "#6B6458", icon: I.doc, label: "Notes", line: "Plain, fast writing with real formatting." },
  sheet: { tint: "#E6F1E8", ink: "#248A3D", icon: I.table, label: "Sheets", line: "Formulas, charts and budgets that calculate." },
  pass: { tint: "#E8EEF6", ink: "#4B7BB5", icon: I.lock, label: "Passes", line: "Passwords and codes, encrypted per note." },
  canvas: { tint: "#EEE8F6", ink: "#7A5BB5", icon: I.board, label: "Canvases", line: "Stickies, frames and arrows for planning." },
  date: { tint: "#E3F1EF", ink: "#2F7F78", icon: I.cake, label: "Dates", line: "Birthdays and events with a live countdown." },
  draw: { tint: "#FBE9E1", ink: "#C4572F", icon: I.pen, label: "Drawings", line: "Sketch with pencil and ink, layer by layer." },
  form: { tint: "#F6ECD9", ink: "#B5731F", icon: I.receipt, label: "Forms", line: "Taxes and paperwork, one guided step at a time." },
} as const;
type K = keyof typeof T;
const mono = "font-family:ui-monospace,'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums";
const serif = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const PINK = "#D16988";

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
<div style="width:${w}px;height:${h}px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:#F3EFE6;color:#1C1C1E;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:24px">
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

// ── shared bits ──
const gut = (w: number) => Math.max(64, Math.round((w - 1312) / 2));
const tile = (k: K, s = 44) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:${s > 40 ? 14 : 12}px;corner-shape:squircle;display:grid;place-items:center;background:${T[k].tint};color:${T[k].ink}">${svg(T[k].icon, Math.round(s * 0.5))}</span>`;
const logo = `<span style="display:inline-flex;align-items:center;gap:10px;font-size:20px;font-weight:700;letter-spacing:-.3px"><span style="width:32px;height:32px;border-radius:10px;corner-shape:squircle;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.doc, 18, 2)}</span>Notables</span>`;
const btn = (t: string, kind: "primary" | "ghost" | "dark" = "primary", icon = "", h = 48) =>
  `<span style="height:${h}px;padding:0 ${h > 44 ? 22 : 18}px;border-radius:999px;display:inline-flex;align-items:center;gap:8px;font-size:${h > 44 ? 17 : 15}px;font-weight:600;white-space:nowrap;${kind === "primary" ? `background:${PINK};color:#fff` : kind === "dark" ? "background:#1C1C1E;color:#fff" : "background:#FDFCF9;color:#1C1C1E;box-shadow:0 0 0 1px #E3DCCB inset"}">${icon ? svg(icon, 18, 1.8, icon === I.apple ? "currentColor" : "none") : ""}${t}</span>`;
const nav0 = (w: number, active = "") => `<nav style="width:${w}px;height:72px;box-sizing:border-box;padding:0 ${gut(w)}px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #E3DCCB">${logo}<div style="display:flex;align-items:center;gap:36px;font-size:15px;font-weight:500;color:#3A362F">${["Features", "Security", "Books", "Pricing"].map((l) => `<span style="${l === active ? "color:#1C1C1E;font-weight:600" : ""}">${l}</span>`).join("")}${btn("Download", "primary", "", 40)}</div></nav>`;
const navM = `<nav style="height:60px;box-sizing:border-box;padding:0 20px;display:flex;align-items:center;justify-content:space-between">${logo}<span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset">${svg(I.menu, 20)}</span></nav>`;
const card = (inner: string, pad = 24, extra = "") => `<div style="border:1px solid #E3DCCB;border-radius:24px;corner-shape:squircle;background:#FDFCF9;padding:${pad}px;box-sizing:border-box;${extra}">${inner}</div>`;
const cover = (title: string, author: string, a: string, b: string, w: number, h = Math.round(w * 1.5), ink = "#fff") =>
  `<div style="width:${w}px;height:${h}px;flex-shrink:0;border-radius:${w > 100 ? 10 : 6}px;overflow:hidden;position:relative;background:linear-gradient(155deg,${a},${b});box-shadow:0 1px 2px rgba(40,30,0,.18),0 ${Math.round(w / 8)}px ${Math.round(w / 3)}px rgba(40,30,0,.22);color:${ink}"><i style="position:absolute;left:0;top:0;bottom:0;width:${Math.max(3, Math.round(w / 28))}px;background:rgba(255,255,255,.18)"></i><div style="position:absolute;left:${w * 0.12}px;right:${w * 0.1}px;top:${h * 0.14}px;${serif};font-size:${Math.round(w * 0.135)}px;line-height:${Math.round(w * 0.16)}px;font-weight:600;letter-spacing:-.2px">${title}</div><div style="position:absolute;left:${w * 0.12}px;right:${w * 0.1}px;bottom:${h * 0.07}px;font-size:${Math.max(9, Math.round(w * 0.07))}px;letter-spacing:1px;text-transform:uppercase;opacity:.85">${author}</div></div>`;
// Real covers, titles and authors come from the in-app Discover board so the website is the same product.
const _disc = readFileSync(`${OUT}/PhoneDiscover.dc.html`, "utf8");
const COVERS: string[] = [];
{
  const re = /<svg viewBox="0 0 200 300"[\s\S]*?<\/svg>/g;
  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = re.exec(_disc))) {
    const t = />([^<]+)<\/text>/.exec(m[0])?.[1] ?? "";
    const key = m[0].slice(0, 200);
    if (seen.has(key)) continue;
    seen.add(key);
    COVERS.push(m[0].replace('width="100%" height="100%"', 'width="100%" height="100%"'));
    void t;
  }
}
const BOOKS = [
  { t: "The Salt Road", a: "Lani", g: "Fantasy", ch: 42, r: "4.8", st: "Ongoing", tag: "New" },
  { t: "Moonlit Archive", a: "Yuki Nakamura", g: "Mystery", ch: 24, r: "4.7", st: "Ongoing", tag: "" },
  { t: "Glass Harbor", a: "M. Okafor", g: "Drama", ch: 31, r: "4.6", st: "Ongoing", tag: "" },
  { t: "Kitsune Courier", a: "Mei Tanaka", g: "Light novel", ch: 20, r: "4.5", st: "Ongoing", tag: "" },
  { t: "Ashfall", a: "Daichi Arai", g: "Manga", ch: 18, r: "4.5", st: "Ongoing", tag: "" },
  { t: "The Seventh Bell", a: "R. Abara", g: "Drama", ch: 9, r: "4.3", st: "Complete", tag: "" },
];
const bk = (i: number, w: number, h?: number) => {
  const hh = h ?? Math.round(w * 1.5);
  return `<div style="width:${w}px;height:${hh}px;flex-shrink:0;border-radius:${w > 90 ? 12 : 8}px;overflow:hidden;position:relative;background:#E3DCCB;box-shadow:0 0 0 0.5px rgba(40,30,0,.2),0 ${Math.round(w / 18)}px ${Math.round(w / 7)}px rgba(40,30,0,.16)">${COVERS[i].replace('width="100%" height="100%"', 'width="100%" height="100%"')}<span style="position:absolute;left:0;top:0;bottom:0;width:${Math.max(3, Math.round(w / 22))}px;background:linear-gradient(90deg,rgba(0,0,0,.28),rgba(0,0,0,0))"></span></div>`;
};
const stars = (n: number, s = 16) => `<span style="display:inline-flex;gap:2px;color:${PINK}">${Array.from({ length: 5 }, (_, i) => svg(I.star, s, 1.8, i < n ? "currentColor" : "none")).join("")}</span>`;

const eyebrow = (t: string, c = PINK) => `<div style="font-size:13px;line-height:18px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:${c}">${t}</div>`;
const H2 = (t: string, w = 14) => `<h2 style="margin:8px 0 0;font-size:${w * 3}px;line-height:${w * 3 + 6}px;font-weight:700;letter-spacing:-.8px">${t}</h2>`;
const footer = (w: number, mobile = false, g = gut(w)) => `<footer style="width:${w}px;box-sizing:border-box;padding:${mobile ? "36px 20px 32px" : `56px ${g}px 40px`};border-top:1px solid #E3DCCB;display:flex;${mobile ? "flex-direction:column;gap:24px" : "justify-content:space-between;align-items:flex-start"}"><div>${logo}<div style="margin-top:10px;font-size:14px;color:#6B6458;max-width:280px">Notes, sheets, passes and books. Encrypted on your device.</div></div><div style="display:flex;gap:${mobile ? 36 : 72}px;font-size:14px;color:#3A362F;line-height:30px">${[["Product", ["Notes", "Security", "Platforms", "Get the app"]], ["Books", ["Discover", "Authors", "Publish", "Guidelines"]], ["Company", ["About", "Privacy", "Terms", "Contact"]]].map(([h, ls]) => `<div><b style="color:#1C1C1E">${h}</b>${(ls as string[]).map((l) => `<div>${l}</div>`).join("")}</div>`).join("")}</div></footer>`;

// mini previews used in feature cards
const mini: Record<K, string> = {
  note: `<div style="${serif};font-size:15px;line-height:22px;color:#3A362F">The dunes were still the colour of ash<span style="display:inline-block;width:2px;height:16px;background:${PINK};vertical-align:-3px;margin-left:2px"></span></div><div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">${[100, 90, 64].map((x) => `<i style="display:block;height:5px;width:${x}%;border-radius:3px;background:#DDD6C6"></i>`).join("")}</div>`,
  sheet: `<div style="display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:1px;background:#E6EDE7;border-radius:10px;overflow:hidden;font-size:12px;${mono}">${[["Revenue", "6,250", "6,820"], ["Costs", "4,820", "5,010"], ["Profit", "1,430", "1,810"]].map((r, i) => r.map((c, j) => `<span style="padding:7px 9px;background:${i === 2 ? "#E6F1E8" : "#fff"};text-align:${j ? "right" : "left"};font-weight:${i === 2 ? 700 : 400};color:${i === 2 && j ? "#248A3D" : "#1C1C1E"}">${c}</span>`).join("")).join("")}</div>`,
  pass: `<div style="${mono};letter-spacing:3px;font-size:18px;color:#4B7BB5">••••••••••</div><div style="margin-top:8px;display:flex;align-items:center;gap:8px;font-size:12px;color:#6B6458"><i style="flex:1;height:5px;border-radius:3px;background:#4B7BB5"></i>Strong</div>`,
  canvas: `<div style="position:relative;height:74px;background-image:radial-gradient(#D5CDBB 1px,transparent 1px);background-size:12px 12px;border-radius:10px"><i style="position:absolute;left:8px;top:8px;width:60px;height:28px;border:1.5px dashed #7A5BB5;border-radius:8px"></i><i style="position:absolute;left:16px;top:16px;width:24px;height:14px;border-radius:3px;background:#FBE9A8"></i><i style="position:absolute;right:10px;top:22px;width:70px;height:36px;border:1.5px dashed #7A5BB5;border-radius:8px"></i><i style="position:absolute;right:20px;top:34px;width:30px;height:16px;border-radius:3px;background:#CFE6D4"></i></div>`,
  date: `<div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:44px;line-height:44px;font-weight:700;letter-spacing:-2px;color:#2F7F78">12</span><span style="font-size:14px;color:#6B6458">days to Maya's birthday</span></div>`,
  draw: `<svg width="100%" height="64" viewBox="0 0 220 64" fill="none"><path d="M6 50c14-30 28-40 44-36s6 28 26 28 30-34 50-34 24 18 40 18" stroke="#C4572F" stroke-width="3" stroke-linecap="round"/></svg>`,
  form: `<div style="display:flex;gap:4px">${[1, 1, 1, 0, 0, 0].map((x) => `<i style="flex:1;height:6px;border-radius:3px;background:${x ? "#B5731F" : "#E3DCCB"}"></i>`).join("")}</div><div style="margin-top:8px;font-size:13px;color:#6B6458">Step 3 of 6 · est. refund <b style="color:#1C1C1E">$1,240</b></div>`,
};

const rd = readFileSync;
function screen(file: string): string {
  const h = rd(`${OUT}/${file}.dc.html`, "utf8");
  const a = h.indexOf("</helmet>") + 9;
  const b = h.indexOf("</x-dc>");
  return h.slice(a, b);
}
function phone(file: string, scale: number): string {
  const w = Math.round(393 * scale), hh = Math.round(852 * scale), bz = Math.max(6, Math.round(10 * scale));
  return `<div style="width:${w + bz * 2}px;height:${hh + bz * 2}px;box-sizing:border-box;padding:${bz}px;border-radius:${Math.round(52 * scale)}px;background:#1C1C1E;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 30px 60px rgba(40,30,0,.22),0 8px 18px rgba(40,30,0,.14);flex-shrink:0"><div style="width:${w}px;height:${hh}px;border-radius:${Math.round(42 * scale)}px;overflow:hidden;position:relative;background:#F3EFE6"><div style="position:absolute;left:0;top:0;width:393px;height:852px;transform:scale(${scale});transform-origin:0 0">${screen(file)}</div></div></div>`;
}
// ───────────────────────── Marketing: separate pages (what Notables is, not a sales pitch) ─────────────────────────
const MNAV = ["Notes", "Security", "Publish", "Platforms"];
const mnav = (w: number, active = "") => `<nav style="width:${w}px;height:72px;box-sizing:border-box;padding:0 ${gut(w)}px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #E3DCCB">${logo}<div style="display:flex;align-items:center;gap:36px;font-size:15px;font-weight:500;color:#3A362F">${MNAV.map((l) => `<span style="${l === active ? `font-weight:600;color:#1C1C1E;box-shadow:0 2px 0 ${PINK};padding:4px 0` : ""}">${l}</span>`).join("")}<span>Books</span>${btn("Get the app", "dark", "", 40)}</div></nav>`;
const mpage = (W: number, title: string, active: string, inner: string, h = 1600) =>
  page(W, h, `Website · ${title}${W > 1440 ? " (" + W + " wide)" : ""}`, mnav(W, active) + `<div style="width:1440px;margin:0 auto">${inner}</div><div style="height:96px"></div>` + footer(W));
const mhead = (eb: string, h1: string, p: string) => `<section style="padding:96px 64px 0"><div style="max-width:820px">${eyebrow(eb)}<h1 style="margin:12px 0 0;font-size:64px;line-height:70px;font-weight:700;letter-spacing:-2px">${h1}</h1><p style="margin:20px 0 0;font-size:22px;line-height:32px;color:#4A453C;max-width:680px">${p}</p></div></section>`;
const dev = (title: string, items: string[], icon: string, sub: string) => card(`<span style="width:48px;height:48px;border-radius:16px;corner-shape:squircle;display:grid;place-items:center;background:#EFEBE2;color:#3A362F">${svg(icon, 24)}</span><div style="margin-top:16px;font-size:22px;font-weight:700;letter-spacing:-.3px">${title}</div><div style="margin-top:4px;font-size:15px;line-height:22px;color:#6B6458">${sub}</div><div style="margin-top:18px;display:flex;flex-direction:column;gap:0">${items.map((t, i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}padding:12px 0;font-size:17px">${t}</div>`).join("")}</div>`, 28);
const DEVICE = { phone: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 19h2", tablet: "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM11 17h2", desktop: "M3 5h18v11H3zM8 20h8M12 16v4" };
const desk = (file: string, sc: number, dw = 1440, dh = 900) => `<div style="width:${Math.round(dw * sc)}px;height:${Math.round(dh * sc)}px;border-radius:14px;overflow:hidden;position:relative;box-shadow:0 0 0 1px rgba(40,30,0,.14),0 24px 48px rgba(40,30,0,.18);flex-shrink:0"><div style="position:absolute;left:0;top:0;width:${dw}px;height:${dh}px;transform:scale(${sc});transform-origin:0 0">${screen(file)}</div></div>`;
const heroCards = () => `<div style="display:flex;gap:28px;align-items:flex-start;margin-right:24px"><div style="margin-top:56px">${phone("PhoneFolderTypesGallery", 0.72)}</div><div>${phone("PhoneNoteSheet", 0.72)}</div></div>`;
const typesList = (Object.keys(T) as K[]);
const noteCard = (k: K) => card(`<div style="display:flex;align-items:center;gap:12px">${tile(k, 44)}<b style="font-size:20px;letter-spacing:-.2px">${T[k].label}</b></div><div style="margin-top:12px;font-size:15px;line-height:22px;color:#6B6458;min-height:44px">${T[k].line}</div><div style="margin-top:14px;padding:14px;border-radius:16px;corner-shape:squircle;background:${k === "note" ? "#FFFDF8" : T[k].tint};box-shadow:0 0 0 1px rgba(40,30,0,.06) inset;min-height:84px;box-sizing:border-box">${mini[k]}</div>`, 22);
const pageLink = (t: string, d: string, ic: string, tintBg: string, tintFg: string) => card(`<span style="width:48px;height:48px;border-radius:16px;corner-shape:squircle;display:grid;place-items:center;background:${tintBg};color:${tintFg}">${svg(ic, 24)}</span><div style="margin-top:16px;font-size:22px;font-weight:700;letter-spacing:-.3px">${t}</div><div style="margin-top:6px;font-size:16px;line-height:24px;color:#6B6458">${d}</div><div style="margin-top:16px;font-size:15px;font-weight:600;color:#9E3B4F">Read more ›</div>`, 28);

function landing(W = 1440): string {
  const hero = `<section style="padding:24px 64px 0;display:flex;align-items:center;justify-content:space-between;height:720px;box-sizing:border-box"><div style="max-width:660px"><h1 style="margin:0;font-size:80px;line-height:84px;font-weight:700;letter-spacing:-2.8px">Notes that<br>stay yours.</h1><p style="margin:24px 0 0;font-size:22px;line-height:32px;color:#4A453C;max-width:560px">Notables is one place to write, calculate, plan and keep secrets. Seven kinds of note, encrypted on your device, on every platform you use. Any notebook can become a book people can read.</p><div style="margin-top:34px;display:flex;gap:12px">${btn("Get the app", "dark", "", 56)}${btn("Browse books", "ghost", I.book, 56)}</div><div style="margin-top:18px;font-size:14px;color:#6B6458">iPhone · iPad · Android · Mac · Windows · Linux</div></div>${heroCards()}</section>`;
  const three = `<section style="padding:48px 64px 0;display:grid;grid-template-columns:repeat(3,1fr);gap:20px">${pageLink("Seven kinds of note", "A budget behaves like a spreadsheet and a password like a vault. Each type has its own tools, thumbnail and colour.", I.doc, "#EFEBE2", "#3A362F")}${pageLink("Private by design", "Notes are encrypted on your device before they sync. Passes add a second lock inside the first.", I.shield, "#E8EEF6", "#4B7BB5")}${pageLink("Notebooks become books", "Add chapters, a cover and audio, then share a link. Readers get a reader on the web and in the app.", I.book, "#FBEFF0", "#9E3B4F")}</section>`;
  const where = `<section style="padding:96px 64px 0;display:flex;align-items:center;justify-content:space-between;gap:48px"><div style="max-width:560px">${eyebrow("On every screen")}${H2("The same app, wherever you write.")}<p style="margin:14px 0 0;font-size:19px;line-height:28px;color:#4A453C">Phone, tablet, foldable or desktop. Layouts follow each device, not the other way around.</p><div style="margin-top:22px;font-size:15px;font-weight:600;color:#9E3B4F">See all platforms ›</div></div><div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:flex-end;max-width:640px">${["iPhone", "iPad", "Android phone", "Android tablet", "Foldables", "macOS", "Windows", "Linux"].map((d) => `<span style="height:44px;padding:0 22px;border-radius:999px;display:inline-flex;align-items:center;font-size:16px;font-weight:500;background:#FDFCF9;box-shadow:0 0 0 1px #E3DCCB inset">${d}</span>`).join("")}</div></section>`;
  return mpage(W, "Marketing · Home", "", hero + three + where, 1700);
}
function notesPage(W = 1440): string {
  const shots = `<section style="padding:96px 64px 0;display:flex;gap:36px;justify-content:center;align-items:flex-start">${phone("PhoneFolderTypes", 0.62)}${phone("PhoneFolderTypesGallery", 0.62)}${phone("PhoneNoteSheet", 0.62)}</section>`;
  const grid = `<section style="padding:64px 64px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:20px">${typesList.map(noteCard).join("")}</section>`;
  return mpage(W, "Marketing · Notes", "Notes", mhead("Seven kinds of note", "Every note knows what it is.", "Your library never looks like a pile of the same page. Each type has its own tools, thumbnail and colour, and they all live in the same folders.") + grid + shots, 2200);
}
function securityPage(W = 1440): string {
  const cards = `<section style="padding:64px 64px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:20px">${[[I.shield, "End-to-end encrypted", "Notes are encrypted on your device. Only your devices hold the keys."], [I.key, "Per-note secrets", "Passes add a second lock inside the first, with codes and strength checks."], [I.device, "Works offline", "Everything is on the device first and synced second."], [I.lock, "Auto-lock", "Locks after five minutes, or the moment you ask. Unlock with Face ID, fingerprint or your device password."]].map(([ic, t, d]) => card(`<span style="color:#9E3B4F">${svg(ic, 26)}</span><div style="margin-top:14px;font-size:19px;font-weight:600">${t}</div><div style="margin-top:6px;font-size:15px;line-height:22px;color:#6B6458">${d}</div>`, 26)).join("")}</section>`;
  const steps = `<section style="padding:80px 64px 0;display:grid;grid-template-columns:repeat(3,1fr);gap:48px">${[["1", "You write", "Text is sealed with a key created on your device."], ["2", "It syncs sealed", "Only the sealed note travels between your devices."], ["3", "You unlock", "Your device opens it. Nobody else can, including us."]].map(([n, t, d]) => `<div><div style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#EAE3D2;font-weight:700">${n}</div><div style="margin-top:14px;font-size:22px;font-weight:700">${t}</div><div style="margin-top:6px;font-size:17px;line-height:26px;color:#4A453C">${d}</div></div>`).join("")}</section>`;
  const shot = `<section style="margin:80px 64px 0;border-radius:32px;corner-shape:squircle;background:#EAE3D2;padding:56px;display:flex;justify-content:center;gap:48px;align-items:center;box-sizing:border-box"><div style="max-width:460px"><h2 style="margin:0;font-size:40px;line-height:46px;font-weight:700;letter-spacing:-1px">Locked on this device. Unlocked by you.</h2><p style="margin:14px 0 0;font-size:18px;line-height:27px;color:#4A453C">A calm lock screen, a quick unlock and nothing in your way once you are in.</p></div>${phone("PhoneLocked", 0.5)}</section>`;
  return mpage(W, "Marketing · Security", "Security", mhead("Security", "Private by design.", "Security should feel like nothing. Your notes are locked on the device, and opening them takes a blink.") + cards + steps + shot, 1900);
}
function publishPage(W = 1440): string {
  const fan = `<section style="padding:80px 64px 0;display:flex;align-items:center;gap:80px"><div style="position:relative;width:560px;height:420px;flex-shrink:0"><div style="position:absolute;left:0;top:70px;transform:rotate(-6deg)">${bk(2, 190)}</div><div style="position:absolute;left:170px;top:10px;z-index:2">${bk(0, 230)}</div><div style="position:absolute;left:380px;top:80px;transform:rotate(6deg)">${bk(1, 180)}</div></div><div style="max-width:560px"><div style="display:flex;flex-direction:column;gap:14px;font-size:19px">${["Chapters, characters and manga pages", "Read, listen and discuss in one place", "You decide who can read, comment and share"].map((t) => `<div style="display:flex;align-items:center;gap:12px"><span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#E6F1E8;color:#248A3D">${svg(I.check, 16, 2.2)}</span>${t}</div>`).join("")}</div><div style="margin-top:28px;display:flex;gap:12px">${btn("Browse books", "primary", I.book)}</div></div></section>`;
  const steps = `<section style="padding:80px 64px 0;display:grid;grid-template-columns:repeat(3,1fr);gap:48px">${[["Arrange", "Turn a notebook into chapters and volumes."], ["Dress", "Add a cover, a blurb and an audio edition."], ["Share", "Publish a link. Readers see a book page and a reader, on the web and in the app."]].map(([t, d], i) => `<div><div style="font-size:14px;font-weight:700;letter-spacing:.8px;color:#9E3B4F">STEP ${i + 1}</div><div style="margin-top:8px;font-size:26px;font-weight:700;letter-spacing:-.4px">${t}</div><div style="margin-top:6px;font-size:17px;line-height:26px;color:#4A453C">${d}</div></div>`).join("")}</section>`;
  return mpage(W, "Marketing · Publish", "Publish", mhead("Publish", "A notebook becomes a book.", "Arrange your chapters, add a cover and an audio edition, and share it with a link. Readers get a beautiful page on the web and a full reader in the app.") + fan + steps, 1700);
}
function platformsPage(W = 1440): string {
  const grid = `<section style="padding:64px 64px 0;display:grid;grid-template-columns:repeat(3,1fr);gap:20px">${dev("Phones", ["iPhone", "Android phones"], DEVICE.phone, "The full app in your pocket.")}${dev("Tablets and foldables", ["iPad", "Android tablets", "Dual-screen foldables", "Folding tablets"], DEVICE.tablet, "Two panes, a hinge-aware spread, and a book that opens like a book.")}${dev("Desktop", ["macOS", "Windows", "Linux"], DEVICE.desktop, "A sidebar, keyboard shortcuts and room to work.")}</section>`;
  const how = `<section style="padding:80px 64px 0;display:flex;gap:64px;align-items:center"><div style="max-width:520px">${eyebrow("In sync")}${H2("Start on one, continue on another.")}<p style="margin:14px 0 0;font-size:19px;line-height:28px;color:#4A453C">Notes sync end-to-end encrypted between your devices, and keep working offline.</p><div style="margin-top:26px;display:flex;gap:12px">${btn("Get the app", "dark", "", 52)}</div></div><div style="display:flex;gap:28px;align-items:flex-end">${desk("DuoNotes", 0.46, 1480, 960)}${phone("PhoneFolderList", 0.5)}</div></section>`;
  return mpage(W, "Marketing · Platforms", "Platforms", mhead("Platforms", "The same calm, everywhere.", "Notables is built for each screen it runs on. Layouts follow the device, not the other way around.") + grid + how, 1700);
}

// ───────────────────────── Marketing: landing (mobile) ─────────────────────────
function landingMobile(): string {
  const W = 393;
  const hero = `<section style="padding:20px 20px 0"><h1 style="margin:0;font-size:46px;line-height:50px;font-weight:700;letter-spacing:-1.6px">Notes that stay yours.</h1><p style="margin:14px 0 0;font-size:17px;line-height:25px;color:#4A453C">One place to write, calculate, plan and keep secrets. Encrypted on your device, on every platform you use.</p><div style="margin-top:22px;display:flex;flex-direction:column;gap:10px">${btn("Get the app", "dark", "", 52)}${btn("Browse books", "ghost", I.book, 52)}</div><div style="margin-top:14px;font-size:13px;color:#6B6458">iPhone · iPad · Android · Mac · Windows · Linux</div></section>
<section style="margin-top:28px;display:flex;justify-content:center;height:560px;overflow:hidden">${phone("PhoneFolderTypesGallery", 0.74)}</section>`;
  const mlink = (t: string, d: string, ic: string, bg: string, fg: string) => card(`<div style="display:flex;gap:14px;align-items:center"><span style="width:44px;height:44px;flex-shrink:0;border-radius:14px;corner-shape:squircle;display:grid;place-items:center;background:${bg};color:${fg}">${svg(ic, 22)}</span><div><b style="font-size:17px">${t}</b><div style="font-size:14px;line-height:19px;color:#6B6458;margin-top:2px">${d}</div></div>${svg(I.chev, 18)}</div>`, 16);
  const links = `<section style="padding:44px 16px 0;display:flex;flex-direction:column;gap:12px">${mlink("Seven kinds of note", "Notes, sheets, passes, canvases, dates, drawings and forms.", I.doc, "#EFEBE2", "#3A362F")}${mlink("Private by design", "Encrypted on your device.", I.shield, "#E8EEF6", "#4B7BB5")}${mlink("Notebooks become books", "Chapters, covers and audio.", I.book, "#FBEFF0", "#9E3B4F")}${mlink("Platforms", "Phones, tablets, foldables and desktop.", DEVICE.phone, "#EFEBE2", "#3A362F")}</section>`;
  const types = `<section style="padding:44px 20px 0">${eyebrow("Seven kinds of note")}<h2 style="margin:8px 0 0;font-size:32px;line-height:38px;font-weight:700;letter-spacing:-.8px">Every note knows what it is.</h2><div style="margin-top:20px;display:flex;flex-direction:column;gap:12px">${typesList.map((k) => card(`<div style="display:flex;align-items:center;gap:12px">${tile(k, 40)}<div><b style="font-size:17px">${T[k].label}</b><div style="font-size:14px;line-height:19px;color:#6B6458">${T[k].line}</div></div></div>`, 14)).join("")}</div></section>`;
  return page(W, 3000, "Website · Marketing · Home (mobile)", navM + hero + links + types + `<div style="height:40px"></div>` + footer(W, true));
}

// ───────────────────────── Public pages (same components as the in-app Books screens) ─────────────────────────
const pill = (t: string, on = false) => `<span style="height:34px;flex-shrink:0;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;font-size:15px;font-weight:${on ? 600 : 500};white-space:nowrap;background:${on ? "#FBEFF0" : "#EFEBE2"};color:${on ? "#9E3B4F" : "#6B6458"};${on ? "box-shadow:0 0 0 .5px rgba(158,59,79,.28)" : ""}">${t}</span>`;
const orig = `<span style="height:20px;flex-shrink:0;display:inline-flex;align-items:center;gap:5px;padding:0 10px;border-radius:999px;font-size:13px;font-weight:600;background:#E6F4EA;color:#248A3D;white-space:nowrap">${svg(I.check, 11, 2.2)}Original</span>`;
const chip2 = (t: string, icon = "") => `<span style="height:26px;display:inline-flex;align-items:center;gap:5px;padding:0 12px;border-radius:999px;font-size:14px;font-weight:600;background:#EFEBE2;color:#3A362F">${icon ? svg(icon, 13, 2) : ""}${t}</span>`;
const stats = (items: [string, string][]) => `<div style="border-radius:20px;corner-shape:squircle;background:#FDFCF9;border:1px solid #E3DCCB;display:flex;padding:14px 0">${items.map(([a, b], i) => `<div style="flex:1;text-align:center;${i ? "border-left:1px solid #EFEBE2;" : ""}"><div style="font-size:22px;line-height:26px;font-weight:700">${a}</div><div style="font-size:13px;line-height:18px;color:#6B6458;margin-top:2px">${b}</div></div>`).join("")}</div>`;
const tabsRow = (tabs: string[], on: number) => `<div style="display:flex;gap:28px;border-bottom:1px solid #E3DCCB">${tabs.map((t, i) => `<span style="padding:12px 0;font-size:17px;font-weight:${i === on ? 700 : 500};color:${i === on ? "#1C1C1E" : "#6B6458"};${i === on ? `box-shadow:0 2px 0 ${PINK};` : ""}">${t}</span>`).join("")}</div>`;
const roundBtn = (d: string, on = false) => `<span style="width:48px;height:48px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;${on ? `background:${PINK};color:#fff` : "background:rgba(253,252,249,.92);color:#1C1C1E;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)"}">${svg(d, 20)}</span>`;
const CHAPTERS: [string, string, string, string][] = [["1", "The caravan left before the heat", "1.2k", "Nov 12"], ["2", "Counting the water", "980", "Nov 15"], ["3", "A rumour of roads", "1.1k", "Nov 19"], ["4", "What the dunes keep", "640", "Nov 24"], ["5", "The scale and the lie", "512", "Nov 28"]];
const chapterRows = (rows = CHAPTERS) => `<div style="border-radius:20px;corner-shape:squircle;overflow:hidden;background:#FDFCF9;border:1px solid #E3DCCB">${rows.map(([n, t, l, d], i) => `<div style="${i ? "border-top:1px solid #EFEBE2;" : ""}display:flex;align-items:center;gap:14px;padding:12px 16px"><span style="width:20px;font-size:15px;color:#6B6458">${n}</span><div style="flex:1;min-width:0"><div style="font-size:17px;line-height:22px;${i < 3 ? "" : "color:#6B6458;"}white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t}</div><div style="display:flex;gap:10px;font-size:13px;color:#6B6458;align-items:center"><span style="display:flex;align-items:center;gap:4px">${svg(I.heart, 12, 1.8)}${l}</span><span>${d}</span></div></div>${i < 3 ? `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:600;background:#E6F4EA;color:#248A3D">Free</span>` : `<span style="color:#9A9384">${svg(I.lock, 16)}</span>`}<span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#F3EFE6;color:#3A362F">${svg(I.headphones, 18)}</span></div>`).join("")}</div>`;

// ───────────── Public web pages: editorial, Apple-Books-web structure in Notables' paper / pink / serif language ─────────────
let CW = 1200; // content column
const GAP = 24;
const gutter = (W: number) => Math.max(24, Math.round((W - CW) / 2));
const hair = "border-top:1px solid #E3DCCB";
const col = (inner: string, extra = "") => `<div style="width:${CW}px;margin:0 auto;box-sizing:border-box;${extra}">${inner}</div>`;
const bookCard = (i: number, w: number) => `<div style="width:${w}px;flex-shrink:0"><div>${bk(i, w)}</div><div style="margin-top:10px;font-size:15px;line-height:20px;font-weight:600">${BOOKS[i].t}</div><div style="font-size:13px;line-height:17px;color:#6B6458;margin-top:1px">${BOOKS[i].a}</div><div style="margin-top:6px">${orig}</div></div>`;
const secHead = (t: string, a = "See all") => `<div style="display:flex;justify-content:space-between;align-items:baseline"><h3 style="margin:0;font-size:22px;line-height:28px;font-weight:700">${t}</h3><span style="font-size:17px;color:#9E3B4F">${a}</span></div>`;

const tabsTxt = ["Home", "Library", "Store", "Audiobooks"];
const STICKY = "position:sticky;top:0;z-index:20;background:rgba(243,239,230,.92);backdrop-filter:blur(14px);";
const siteNav = (active: string, W = 1440) => {
  if (W < 1100) return `<nav style="${STICKY}height:56px;box-sizing:border-box;padding:0 20px;display:flex;align-items:center;gap:20px;border-bottom:1px solid #E3DCCB">${logo}<span style="flex:1"></span><span style="color:#1C1C1E">${svg(I.search, 20)}</span></nav>`;
  return `<nav style="${STICKY}height:56px;box-sizing:border-box;padding:0 20px;display:flex;align-items:center;gap:32px;border-bottom:1px solid #E3DCCB">${logo}<span style="display:flex;gap:28px;font-size:15px">${tabsTxt.map((l) => `<span style="font-weight:${l === active ? 600 : 500};color:${l === active ? "#9E3B4F" : "#6B6458"}">${l}</span>`).join("")}</span><span style="flex:1"></span><span style="width:240px;height:34px;box-sizing:border-box;padding:0 12px;border-radius:999px;background:#EFEBE2;display:flex;align-items:center;gap:8px;font-size:14px;color:#6B6458">${svg(I.search, 16)}Search books</span><span style="width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#F7E3E5;color:#9E3B4F;font-size:14px;font-weight:600">L</span></nav>`;
};
const shelfTitle = (t: string, sub = "") => `<div style="${hair};padding-top:18px;display:flex;align-items:baseline;gap:8px"><h3 style="margin:0;font-size:22px;line-height:28px;font-weight:700;letter-spacing:-.2px">${t}</h3><span style="color:#6B6458;display:inline-flex;align-self:center">${svg(I.chev, 18, 2)}</span>${sub ? `<span style="margin-left:6px;font-size:15px;color:#6B6458">${sub}</span>` : ""}</div>`;
const bkTile = (i: number, w: number) => `<div style="width:${w}px;flex-shrink:0">${bk(i, w)}<div style="margin-top:12px;font-size:15px;line-height:20px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${BOOKS[i].t}</div><div style="font-size:14px;line-height:18px;color:#6B6458;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${BOOKS[i].a}</div><div style="margin-top:2px;font-size:13px;line-height:17px;color:#9A9384">${BOOKS[i].g}</div></div>`;
const cw = (n: number) => Math.floor((CW - GAP * (n - 1)) / n);
const shelf = (t: string, idx: number[], n: number, sub = "") => `<div style="margin-top:40px">${shelfTitle(t, sub)}<div style="margin-top:18px;display:flex;gap:${GAP}px">${idx.slice(0, n).map((i) => bkTile(i, cw(n))).join("")}</div></div>`;
const listenDot = `<span style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#F7E3E5;color:#9E3B4F;flex-shrink:0">${svg(I.headphones, 17)}</span>`;
const link = (t: string) => `<span style="font-size:15px;font-weight:600;color:#9E3B4F">${t}</span>`;
const pinkBtn = (t: string, icon: string, h = 48) => btn(t, "primary", icon, h);

function discover(W = 1440): string {
  CW = Math.min(1200, W - (W < 1100 ? 48 : 96));
  const n = W < 1100 ? 3 : 5;
  const big = W >= 1100;
  const feat1 = `<div style="flex:${big ? 2 : 1};min-width:0;height:${big ? 400 : 360}px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;overflow:hidden;position:relative;background:linear-gradient(120deg,#F8DEBE,#EDB180 70%,#D98E62);padding:${big ? 44 : 32}px;display:flex;flex-direction:column;justify-content:flex-end"><div style="position:absolute;right:${big ? 56 : 24}px;top:${big ? 48 : 40}px;transform:rotate(3deg)">${bk(0, big ? 210 : 150)}</div><div style="font-size:12px;font-weight:700;letter-spacing:.8px;color:#7A3F22">FEATURED · NEW CHAPTERS EVERY FRIDAY</div><div style="${serif};font-size:${big ? 52 : 40}px;line-height:${big ? 56 : 44}px;font-weight:500;letter-spacing:-.8px;margin-top:8px;max-width:${big ? 440 : 300}px;color:#2B1A10">The Salt Road</div><div style="font-size:17px;color:#6B3A20;margin-top:6px;max-width:420px">Lani · A caravan leaves before the heat, carrying everything its people agreed never to discuss.</div><div style="margin-top:20px;display:flex;gap:10px">${pinkBtn("Read free", I.book, 48)}${btn("Listen", "ghost", I.headphones, 48)}</div></div>`;
  const feat2 = big ? `<div style="flex:1;min-width:0;height:400px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;overflow:hidden;position:relative;background:linear-gradient(160deg,#2C2F6B,#1B1D49);padding:36px;display:flex;flex-direction:column;justify-content:flex-end;color:#F4EBD0"><div style="position:absolute;left:50%;top:36px;transform:translateX(-50%) rotate(-3deg)">${bk(1, 150)}</div><div style="font-size:12px;font-weight:700;letter-spacing:.8px;color:#C9B8F2">NEW · MYSTERY</div><div style="${serif};font-size:32px;line-height:38px;margin-top:6px">Moonlit Archive</div><div style="font-size:15px;color:#BDB6E0;margin-top:2px">Yuki Nakamura</div></div>` : "";
  const prog: [number, string, number, boolean][] = [[0, "Volume 1 · Chapter 12", 64, false], [1, "Chapter 7 · Listening", 31, true], [3, "Chapter 3", 12, false]];
  const cont = `<div style="margin-top:40px">${shelfTitle("Continue", "Pick up where you left off")}<div style="margin-top:18px;display:grid;grid-template-columns:repeat(${big ? 3 : 2},1fr);gap:${GAP}px">${prog.slice(0, big ? 3 : 2).map(([i, ch, p, au]) => `<div style="display:flex;align-items:center;gap:16px;padding:14px;border-radius:20px;corner-shape:squircle;background:#FDFCF9;border:1px solid #E3DCCB;box-sizing:border-box">${bk(i, 56, 84)}<div style="flex:1;min-width:0"><div style="${serif};font-size:19px;line-height:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${BOOKS[i].t}</div><div style="font-size:14px;color:#6B6458;margin-top:1px">${ch}</div><div style="margin-top:10px;height:4px;border-radius:2px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:${p}%;height:100%;background:${PINK}"></i></div></div><span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:${au ? "#F7E3E5" : PINK};color:${au ? "#9E3B4F" : "#fff"};flex-shrink:0">${svg(au ? I.headphones : I.play, 17, 1.8)}</span></div>`).join("")}</div></div>`;
  const authors = `<div style="margin-top:40px">${shelfTitle("Authors to follow")}<div style="margin-top:18px;display:flex;gap:${GAP}px">${[["Lani", "1.2k followers", "#D16988"], ["Yuki Nakamura", "3.4k followers", "#5A4FA8"], ["M. Okafor", "860 followers", "#2F7F78"], ["Mei Tanaka", "2.1k followers", "#C4572F"], ["Daichi Arai", "940 followers", "#1C1C1E"]].slice(0, big ? 5 : 3).map(([n, f2, c]) => `<div style="width:${cw(big ? 5 : 3)}px;display:flex;flex-direction:column;align-items:center;text-align:center"><span style="width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:${c};color:#fff;font-size:38px;font-weight:600">${n[0]}</span><div style="margin-top:12px;font-size:16px;font-weight:600">${n}</div><div style="font-size:13px;color:#6B6458">${f2}</div><div style="margin-top:8px;font-size:14px;font-weight:600;color:#9E3B4F">Follow</div></div>`).join("")}</div></div>`;
  const charts = (n2: number) => `<div style="margin-top:40px">${shelfTitle("Top charts", "This week")}<div style="margin-top:8px;display:grid;grid-template-columns:repeat(${n2},1fr);column-gap:${GAP + 8}px">${[0, 1, 2, 3, 4, 5].map((k) => { const i = [0, 1, 2, 4, 3, 5][k]; return `<div style="display:flex;align-items:center;gap:16px;padding:14px 0;${k >= n2 ? "" : ""}border-bottom:1px solid #E3DCCB"><span style="width:22px;text-align:center;font-size:20px;font-weight:700;color:#9A9384">${k + 1}</span>${bk(i, 52, 78)}<div style="flex:1;min-width:0"><div style="font-size:16px;line-height:21px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${BOOKS[i].t}</div><div style="font-size:14px;color:#6B6458">${BOOKS[i].a} · ${BOOKS[i].g}</div></div>${link("Read")}</div>`; }).join("")}</div></div>`;
  const genres = (() => { const gs: [string, string, string][] = [["Fantasy", "#FBE9E1", "#C4572F"], ["Romance", "#FBEFF0", "#9E3B4F"], ["Sci-fi", "#E8EEF6", "#4B7BB5"], ["Mystery", "#EEE8F6", "#7A5BB5"], ["Slice of life", "#E3F1EF", "#2F7F78"], ["Manga", "#F6ECD9", "#B5731F"]]; const k = big ? 6 : 3; return `<div style="margin-top:40px">${shelfTitle("Browse by genre")}<div style="margin-top:18px;display:grid;grid-template-columns:repeat(${k},1fr);gap:${GAP - 8}px">${gs.slice(0, k).map(([t, bg, fg]) => `<div style="height:84px;box-sizing:border-box;padding:16px 18px;border-radius:20px;corner-shape:squircle;background:${bg};color:${fg};display:flex;align-items:flex-end;${serif};font-size:22px;line-height:26px">${t}</div>`).join("")}</div></div>`; })();
  const body = siteNav("Home", W) + col(`<div style="padding-top:32px;display:flex;gap:${GAP}px">${feat1}${feat2}</div>` + cont + shelf("Trending novels", [0, 1, 2, 3, 4], n) + shelf("New chapters this week", [5, 1, 4, 2, 0], n, "Updated Friday") + shelf("Audiobooks", [2, 0, 5, 1, 3], n, "Narrated") + charts(W < 1100 ? 2 : 3) + authors + shelf("Light novels & manga", [3, 4, 5, 0, 1], n) + genres) + `<div style="height:72px"></div>` ;
  return page(W, 1573, `Website · Books · Discover${W < 1100 ? " (tablet)" : ""}`, body);
}

const reviews: [string, string, string, string][] = [
  ["Slow and sunburnt", "I counted the skins along with Imara. Never wanted a chapter to end.", "Maya", "Nov 26"],
  ["Friday cannot come fast enough", "The water is a character. Hamid might be my favourite liar in years.", "Jonas", "Nov 22"],
  ["Quiet, strange, perfect", "Listened on the train, then read the same chapter again that night.", "Ines", "Nov 19"],
];
function bookPage(W = 1440): string {
  CW = Math.min(1200, W - (W < 1100 ? 48 : 96));
  const big = W >= 1100;
  const coverW = big ? 300 : 240;
  const left = `<div style="flex-shrink:0;position:relative">${bk(0, coverW)}</div>`;
  const right = `<div style="flex:1;min-width:0;${big ? "" : "text-align:center;display:flex;flex-direction:column;align-items:center"}"><div style="font-size:14px;color:#6B6458">Store › Fantasy</div><h1 style="${serif};margin:8px 0 0;font-size:${big ? 56 : 44}px;line-height:${big ? 60 : 50}px;font-weight:500;letter-spacing:-1px">The Salt Road</h1><div style="margin-top:6px;font-size:21px;color:#9E3B4F">Lani</div><div style="margin-top:6px;font-size:15px;color:#6B6458">Fantasy · Ongoing · 42 chapters · 13+</div><div style="margin-top:22px;display:flex;gap:10px;align-items:center">${pinkBtn("Read free", I.book, 50)}${btn("Listen", "ghost", I.headphones, 50)}${roundBtn(I.heart)}${roundBtn(I.share)}</div><p style="margin:26px 0 0;${serif};font-size:21px;line-height:33px;color:#2E2A22;max-width:660px">A caravan leaves before the heat, carrying salt, water and everything its people agreed never to discuss. Imara counts the skins, then counts them again, then a third time. <span style="color:#9E3B4F;font-family:-apple-system,'SF Pro Text',sans-serif;font-size:16px;font-weight:600">more</span></p><div style="margin-top:16px;display:flex;gap:8px">${orig.replace("height:20px", "height:26px").replace("font-size:13px", "font-size:14px")}${chip2("Narrated", I.headphones)}</div></div>`;
  const hist = [78, 15, 5, 1, 1];
  const ratings = `<div style="margin-top:56px">${shelfTitle("Ratings & reviews")}<div style="margin-top:22px;display:flex;gap:${big ? 72 : 40}px;align-items:center"><div style="text-align:center;flex-shrink:0"><div style="font-size:76px;line-height:80px;font-weight:700;letter-spacing:-2px">4.8</div><div style="font-size:14px;font-weight:700;color:#6B6458;letter-spacing:.6px">OUT OF 5</div></div><div style="flex:1;max-width:520px">${hist.map((p, i) => `<div style="display:flex;align-items:center;gap:12px;height:18px"><span style="width:60px;display:flex;justify-content:flex-end">${stars(5 - i, 9)}</span><span style="flex:1;height:4px;border-radius:2px;background:#E3DCCB;overflow:hidden"><i style="display:block;width:${p}%;height:100%;background:#6B6458"></i></span></div>`).join("")}<div style="margin-top:6px;text-align:right;font-size:14px;color:#6B6458">2.1k ratings</div></div></div><div style="margin-top:28px;display:grid;grid-template-columns:repeat(${big ? 3 : 2},1fr);gap:${GAP - 8}px">${reviews.slice(0, big ? 3 : 2).map(([h, t, n, d]) => `<div style="border-radius:20px;corner-shape:squircle;background:#FDFCF9;border:1px solid #E3DCCB;padding:20px;box-sizing:border-box"><div style="display:flex;justify-content:space-between;align-items:center">${stars(5, 13)}<span style="font-size:13px;color:#9A9384">${d}</span></div><div style="margin-top:10px;font-size:16px;font-weight:600">${h}</div><div style="margin-top:6px;${serif};font-size:17px;line-height:26px;color:#2E2A22">${t}</div><div style="margin-top:12px;font-size:14px;color:#6B6458">${n}</div></div>`).join("")}</div></div>`;
  const rows = CHAPTERS.slice(0, 5).map(([n, t, l, d], i) => `<div style="display:flex;align-items:center;gap:18px;padding:14px 0;border-bottom:1px solid #E3DCCB"><span style="width:22px;font-size:15px;color:#9A9384;text-align:center">${n}</span><div style="flex:1;min-width:0"><div style="font-size:17px;line-height:22px;${i < 3 ? "" : "color:#6B6458"}">${t}</div><div style="font-size:13px;color:#6B6458;margin-top:1px">${d} · ${l} likes</div></div>${i < 3 ? `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:600;background:#E6F4EA;color:#248A3D">Free</span>` : `<span style="color:#9A9384">${svg(I.lock, 16)}</span>`}${listenDot}</div>`).join("");
  const chapters = `<div style="margin-top:56px">${shelfTitle("Chapters", "3 open to everyone · the rest free with an account")}<div style="margin-top:6px">${rows}</div><div style="margin-top:14px">${link("Show all 42 chapters")}</div></div>`;
  const info: [string, string][] = [["Author", "Lani"], ["Genre", "Fantasy"], ["Length", "186k words"], ["Age", "13+"], ["Updated", "Fridays"], ["Language", "English"], ["Status", "Ongoing"], ["Edition", "Original"]];
  const infoG = `<div style="margin-top:56px">${shelfTitle("Information")}<div style="margin-top:20px;display:grid;grid-template-columns:repeat(${big ? 4 : 2},1fr);gap:22px ${GAP}px">${info.map(([k, v]) => `<div><div style="font-size:13px;color:#9A9384;letter-spacing:.4px">${k}</div><div style="font-size:16px;margin-top:2px;${k === "Author" ? "color:#9E3B4F;font-weight:600" : ""}">${v}</div></div>`).join("")}</div></div>`;
  const hero = `<div style="padding-top:48px;display:flex;${big ? "gap:64px;align-items:flex-start" : "flex-direction:column;align-items:center;gap:28px"}">${left}${right}</div>`;
  const body = siteNav("Store", W) + col(hero + ratings + chapters + infoG + shelf("You might also like", [1, 2, 3, 4, 5], W < 1100 ? 3 : 5)) + `<div style="height:72px"></div>` ;
  return page(W, 1452, `Website · Books · Book page${W < 1100 ? " (tablet)" : ""}`, body);
}

function authorPage(W = 1440): string {
  CW = Math.min(1200, W - (W < 1100 ? 48 : 96));
  const big = W >= 1100;
  const vchip = `<span style="height:26px;padding:0 10px 0 8px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:600;background:#E8EEF6;color:#4B7BB5">${svg(I.check, 13, 2.4)}Verified author</span>`;
  const stat = (v: string, l: string, i: number) => `<div style="padding:0 ${big ? 28 : 18}px;${i ? "border-left:1px solid #E3DCCB;" : "padding-left:0;"}"><div style="font-size:26px;line-height:30px;font-weight:700;letter-spacing:-.4px">${v}</div><div style="margin-top:2px;font-size:13px;color:#6B6458">${l}</div></div>`;
  const head = `<div style="padding-top:56px;display:flex;gap:36px;align-items:center;${big ? "" : "flex-direction:column;text-align:center"}"><span style="position:relative;width:128px;height:128px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#F4B2C0,#D16988);font-size:54px;font-weight:600;color:#fff;flex-shrink:0;box-shadow:0 10px 24px rgba(209,105,136,.28)">L</span><div style="flex:1;min-width:0;${big ? "" : "display:flex;flex-direction:column;align-items:center"}"><div style="display:flex;align-items:center;gap:12px"><span style="font-size:44px;line-height:50px;font-weight:700;letter-spacing:-1px">Lani</span>${vchip}</div><div style="font-size:15px;color:#6B6458;margin-top:2px">@lani · Writing since 2024</div><p style="margin:14px 0 0;${serif};font-size:20px;line-height:31px;color:#2E2A22;max-width:560px">Slow, sunburnt fantasy about people who count things: water, debts, steps. New chapters every Friday.</p><div style="margin-top:20px;display:flex;gap:10px;align-items:center">${pinkBtn("Follow", I.plus, 46)}${roundBtn(I.bell)}${roundBtn(I.share)}</div></div>${big ? `<div style="display:flex;align-self:center;flex-shrink:0">${[["1.2k", "Followers"], ["3", "Books"], ["48k", "Reads"], ["4.8", "Avg rating"]].map(([v, l], i) => stat(v, l, i)).join("")}</div>` : ""}</div>${big ? "" : `<div style="margin-top:28px;display:flex;justify-content:center">${[["1.2k", "Followers"], ["3", "Books"], ["48k", "Reads"], ["4.8", "Avg rating"]].map(([v, l], i) => stat(v, l, i)).join("")}</div>`}`;
  const facts = "";
  const next = `<div style="margin-top:40px;border-radius:20px;corner-shape:squircle;background:#FBEFF0;border:1px solid #F0D3D8;padding:16px 20px;display:flex;align-items:center;gap:16px"><span style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.cal, 19)}</span><div style="flex:1"><div style="font-size:17px;font-weight:600;color:#9E3B4F">Next chapter · Friday</div><div style="font-size:15px;color:#6B6458">The Salt Road, Chapter 43</div></div>${svg(I.chev, 18)}</div>`;
  const works = `<div style="margin-top:40px">${shelfTitle("Books by Lani")}<div style="margin-top:18px;display:flex;gap:${GAP}px">${[0, 4, 5].map((i) => `<div style="width:${cw(big ? 5 : 3)}px">${bkTile(i, cw(big ? 5 : 3)).replace(BOOKS[i].a, "Lani")}<div style="margin-top:8px;display:flex;align-items:center;gap:8px">${stars(5, 12)}<span style="font-size:13px">${BOOKS[i].r}</span></div></div>`).join("")}</div></div>`;
  const updates = `<div style="margin-top:48px">${shelfTitle("Updates")}${[["Chapter 42 · The scale and the lie", "Nov 28"], ["Chapter 41 · What the dunes keep", "Nov 24"], ["Volume 3 announced: The Well at Teru", "Nov 12"]].map(([t, d]) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:16px 0;border-bottom:1px solid #E3DCCB"><span style="font-size:17px">${t}</span><span style="font-size:14px;color:#9A9384">${d}</span></div>`).join("")}</div>`;
  const body = siteNav("Store", W) + col(head + facts + next + works + updates) + `<div style="height:72px"></div>` ;
  return page(W, 1424, `Website · Books · Author${W < 1100 ? " (tablet)" : ""}`, body);
}

function readerPage(W = 1440, flip = false): string {
  // The screen is the page: full-bleed paper, controls float on top, no desk and no card.
  const spread = W >= 1100;
  const H = spread ? 960 : 1060;
  const sf = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
  const rb = (d: string) => `<span style="width:44px;height:44px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;background:rgba(253,252,249,.9);color:#1C1C1E;box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)">${svg(d, 20)}</span>`;
  const p = (t: string) => `<p style="${sf};margin:0 0 20px;font-size:22px;line-height:35px;color:#24221F">${t}</p>`;
  const pad = spread ? "112px 96px 96px" : "120px 80px 100px";
  const col = (inner: string, num: string, head: string, right = false) => `<div style="max-width:560px;margin:0 auto;width:100%;height:100%;display:flex;flex-direction:column"><div style="${sf};font-size:13px;letter-spacing:.5px;color:#8A8372;margin-bottom:26px;${right ? "text-align:right" : ""}">${head}</div>${inner}<div style="margin-top:auto;text-align:center;${sf};font-size:13px;color:#8A8372">${num}</div></div>`;
  const half = (inner: string, side: "L" | "R") => `<div style="flex:1;min-width:0;height:100%;box-sizing:border-box;padding:${pad};position:relative;overflow:hidden;background:${spread ? (side === "L" ? "linear-gradient(90deg,#FFFDF8 90%,#F3EEDF)" : "linear-gradient(270deg,#FFFDF8 90%,#F3EEDF)") : "#FFFDF8"}">${inner}</div>`;
  const title = `<h2 style="${sf};margin:0 0 26px;font-size:36px;line-height:42px;font-weight:500">Chapter 3<br>The caravan left before the heat</h2>`;
  const t1 = p("The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time, because counting was the only part of the journey she could control.") + p("By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about.") + p("Hamid rode at the back, as he always did, watching the line of the caravan the way a shepherd watches weather.");
  const t2 = p("“We will not reach it tonight,” he said, when she dropped back beside him.") + p("“We will reach it tomorrow,” she said. “That is not the same thing, and it is better.”") + p("He laughed, the first time in three days, and the sound carried further than either of them expected across the flat grey sand.");
  const t3 = p("The well at Teru was a dark coin in the plain, ringed by the bones of other caravans.") + p("Imara counted the skins one last time. Twelve full, two soft, one she did not trust.");
  const leftPage = half(col(title + t1, "24", "THE SALT ROAD"), "L");
  const rightPage = half(col(t2, "25", "CHAPTER 3", true), "R");
  const single = half(col(title + t1 + p("“We will not reach it tonight,” he said, when she dropped back beside him.") + p("“We will reach it tomorrow,” she said. “That is not the same thing, and it is better."), "24", "THE SALT ROAD"), "L");
  let pages: string;
  if (!spread) {
    pages = flip
      ? `<div style="position:absolute;inset:0;display:flex">${half(col(t3, "25", "CHAPTER 3"), "L")}</div><div style="position:absolute;left:0;top:0;width:100%;height:100%;perspective:3200px;perspective-origin:0 50%"><div style="width:100%;height:100%;transform-origin:0 50%;transform:rotateY(-24deg);position:relative;box-shadow:0 0 60px rgba(40,30,0,.3)">${single}<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(40,30,0,0),rgba(40,30,0,.14))"></div></div></div>`
      : `<div style="position:absolute;inset:0;display:flex">${single}</div>`;
  } else if (flip) {
    pages = `<div style="position:absolute;inset:0;display:flex"><div style="width:50%;height:100%;flex-shrink:0;display:flex">${leftPage}</div><div style="width:50%;height:100%;flex-shrink:0;position:relative">${half(col(t3, "27", "CHAPTER 3", true), "R").replace("flex:1;", "width:100%;")}<div style="position:absolute;left:55%;top:0;width:35%;height:100%;background:linear-gradient(90deg,rgba(40,30,0,.28),rgba(40,30,0,0))"></div></div></div><div style="position:absolute;left:50%;top:0;width:50%;height:100%;perspective:3000px;perspective-origin:0 50%"><div style="width:100%;height:100%;transform-origin:0 50%;transform:rotateY(-52deg);position:relative;box-shadow:-6px 0 40px rgba(40,30,0,.25)">${rightPage.replace("flex:1;", "width:100%;")}<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(40,30,0,.02),rgba(40,30,0,.2))"></div></div></div>`;
  } else {
    pages = `<div style="position:absolute;inset:0;display:flex">${leftPage}<div style="width:1px;background:#E3DCCB"></div>${rightPage}</div>`;
  }
  const chrome = `<div style="position:absolute;left:24px;right:24px;top:24px;height:52px;display:flex;align-items:center;justify-content:space-between"><div style="display:flex;align-items:center;gap:8px">${rb(I.back)}<span style="font-size:15px;color:#6B6458">The Salt Road · Chapter 3</span></div><div style="display:flex;gap:8px">${rb(I.list)}${rb(I.search)}${rb(I.aa)}</div></div><div style="position:absolute;left:40px;right:40px;bottom:26px;display:flex;align-items:center;gap:14px;font-size:13px;color:#6B6458"><span>${spread ? "24–25" : "24"}</span><span style="flex:1;height:3px;border-radius:2px;background:#E6DFCD;overflow:hidden"><i style="display:block;width:31%;height:100%;background:${PINK}"></i></span><span>31% · 1 h 12 m left</span></div>`;
  const name = flip ? (spread ? "Chapter reader · turning a page" : "Chapter reader · turning a page (tablet)") : `Chapter reader${W < 1100 ? " (tablet)" : ""}`;
  return page(W, H, `Website · Books · ${name}`, `<div style="position:absolute;inset:0;background:#FFFDF8"></div>${pages}${chrome}`);
}
const circ2 = "width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:rgba(253,252,249,.92);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 2px 8px rgba(40,30,0,.08)";

// mobile web: same screens as the app, with the web header and an "Open in app" bar instead of the tab bar
const mHead = `<div style="height:60px;box-sizing:border-box;padding:0 16px;display:flex;align-items:center;justify-content:space-between">${logo}<span style="display:flex;gap:8px"><span style="${circ2}">${svg(I.search, 19)}</span><span style="${circ2}">${svg(I.menu, 19)}</span></span></div>`;
const mBar = `<div style="position:absolute;left:12px;right:12px;bottom:20px;z-index:6;height:60px;box-sizing:border-box;padding:0 8px 0 18px;border-radius:999px;background:rgba(253,252,249,.96);box-shadow:0 0 0 .5px rgba(40,30,0,.14),0 8px 24px rgba(40,30,0,.14);display:flex;align-items:center;gap:12px"><span style="flex:1;font-size:14px;line-height:18px"><b>Read in the app</b><br><span style="color:#6B6458">Sync, listen, follow</span></span>${btn("Open", "primary", "", 44)}</div>`;
function bookMobile(): string {
  const W = 393;
  const body = `<div style="background:linear-gradient(#F6E2CD,#F3EFE6 300px)">${mHead}<div style="display:flex;justify-content:center;padding-top:6px">${bk(0, 132)}</div><div style="text-align:center;padding:16px 16px 0"><div style="${serif};font-size:30px;line-height:36px">The Salt Road</div><div style="font-size:17px;color:#9E3B4F;margin-top:2px">Lani</div><div style="margin-top:8px;display:flex;justify-content:center;align-items:center;gap:8px">${stars(5, 14)}<b style="font-size:15px">4.8</b><span style="font-size:14px;color:#6B6458">· 2.1k ratings</span></div></div><div style="margin:16px 16px 0;display:flex;gap:10px"><span style="flex:1">${btn("Read free", "primary", I.book, 52).replace("display:inline-flex", "display:flex;justify-content:center").replace("padding:0 22px", "padding:0 12px")}</span><span style="flex:1">${btn("Listen", "ghost", I.headphones, 52).replace("display:inline-flex", "display:flex;justify-content:center").replace("padding:0 22px", "padding:0 12px")}</span>${roundBtn(I.heart)}</div></div><div style="margin:16px 16px 0">${stats([["Fantasy", "GENRE"], ["42", "CHAPTERS"], ["186k", "LENGTH"], ["13+", "AGE"]]).replace(/font-size:22px;line-height:26px/g, "font-size:17px;line-height:22px").replace(/font-size:13px;line-height:18px;color:#6B6458;margin-top:2px/g, "font-size:11px;line-height:14px;letter-spacing:.5px;color:#6B6458;margin-top:2px")}</div><div style="margin:14px 20px 0;display:flex;gap:8px;flex-wrap:wrap">${orig}${chip2("Ongoing")}${chip2("Narrated", I.headphones)}</div><p style="margin:12px 20px 0;${serif};font-size:18px;line-height:28px;color:#2E2A22">A caravan leaves before the heat, carrying salt, water and everything its people agreed never to discuss.</p><div style="margin:22px 20px 0">${tabsRow(["Chapters", "Characters", "Reviews"], 0)}<div style="margin:10px 0;font-size:14px;color:#6B6458">3 open to everyone · the rest free with an account</div>${chapterRows(CHAPTERS.slice(0, 4))}</div><div style="height:110px"></div>${mBar}`;
  return page(W, 1172, "Website · Books · Book page (mobile)", body);
}
function discoverMobile(): string {
  const W = 393;
  const shelf2 = (t: string, idx: number[]) => `<div style="margin-top:26px"><div style="padding:0 20px;display:flex;justify-content:space-between;align-items:baseline"><h3 style="margin:0;font-size:20px;line-height:24px;font-weight:700">${t}</h3><span style="font-size:15px;color:#9E3B4F">See all</span></div><div style="margin-top:12px;padding:0 16px;display:flex;gap:12px;overflow:hidden">${idx.map((i) => bookCard(i, 112)).join("")}</div></div>`;
  const body = `${mHead}<div style="padding:4px 20px 0"><div style="font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.4px">Home</div></div><div style="padding:14px 16px 0;display:flex;gap:8px;overflow:hidden">${["All", "Fantasy", "Romance", "Sci-fi", "Mystery"].map((c, i) => pill(c, i === 0)).join("")}</div><div style="margin:16px 16px 0;border-radius:20px;corner-shape:squircle;background:#FDFCF9;border:1px solid #E3DCCB;padding:12px;display:flex;gap:12px;align-items:center">${bk(0, 52, 78)}<div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:700;letter-spacing:.6px;color:#6B6458">CONTINUE READING</div><div style="${serif};font-size:20px;line-height:26px">The Salt Road</div><div style="font-size:14px;color:#6B6458">Volume 1 · Chapter 12</div><div style="margin-top:6px;height:4px;border-radius:2px;background:#EFEBE2;overflow:hidden"><i style="display:block;width:64%;height:100%;background:${PINK}"></i></div></div><span style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${PINK};color:#fff">${svg(I.play, 18, 1.8)}</span></div>${shelf2("Trending novels", [0, 1, 2])}${shelf2("Light novels & manga", [3, 4, 5])}<div style="height:110px"></div>${mBar}`;
  return page(W, 1029, "Website · Books · Discover (mobile)", body);
}


const out: Record<string, [number, number, string]> = {};
const files: Record<string, string> = {
  SiteHome: landing(), SiteHomeMobile: landingMobile(), SiteDiscover: discover(), SiteBook: bookPage(), SiteAuthor: authorPage(), SiteReader: readerPage(),
  SiteDiscoverMobile: discoverMobile(), SiteBookMobile: bookMobile(),
  SiteHomeWide: landing(1706), SiteNotes: notesPage(), SiteSecurity: securityPage(), SitePublish: publishPage(), SitePlatforms: platformsPage(), SiteDiscoverWide: discover(1706), SiteBookWide: bookPage(1706), SiteAuthorWide: authorPage(1706), SiteReaderWide: readerPage(1706),
  SiteDiscoverTablet: discover(834), SiteBookTablet: bookPage(834), SiteAuthorTablet: authorPage(834), SiteReaderTablet: readerPage(834), SiteReaderFlipWide: readerPage(1706, true), SiteReaderFlipTablet: readerPage(834, true),
};
for (const [n, h] of Object.entries(files)) {
  writeFileSync(`${OUT}/${n}.dc.html`, h);
  const m = /width:(\d+)px;height:(\d+)px;box-sizing/.exec(h)!;
  out[n] = [+m[1], +m[2], ""];
}
console.log(JSON.stringify(out));
