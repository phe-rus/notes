// Notables logo: concept exploration board + system board for the recommended mark.
import { writeFileSync } from "node:fs";
const OUT = new URL("../project/", import.meta.url).pathname;
const PINK = "#D16988", INK = "#1C1C1E", PAPER = "#FFFDF8", BG = "#F3EFE6";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";

const page = (w: number, h: number, title: string, body: string, bg = BG) => `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${title}</title></head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width:${w}px;height:${h}px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:${bg};color:${INK};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:24px">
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

// ── Marks, drawn on a 64×64 grid, one colour (currentColor) so they work on any ground ──
const S = `fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"`;
const MARKS: { id: string; name: string; line: string; svg: string }[] = [
  { id: "fold", name: "Folded page", line: "A note, with the dog-ear of every paper thing you keep.", svg: `<path ${S} d="M21 12h16l11 11v25a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"/><path ${S} d="M37 12v8a3 3 0 0 0 3 3h8"/><path ${S} d="M24 33h16M24 41h11"/>` },
  { id: "ribbon", name: "Page and ribbon", line: "Notes that can become books: a page with a bookmark.", svg: `<path ${S} d="M20 12h24a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"/><path d="M36 12v21l5-4 5 4V12z" fill="currentColor"/><path ${S} d="M23 28h7M23 36h12"/>` },
  { id: "leaves", name: "Two leaves", line: "A note and a book, layered: private pages and public ones.", svg: `<path ${S} opacity=".55" d="M26 10h20a4 4 0 0 1 4 4v28"/><path ${S} d="M18 18h22a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4z"/><path ${S} d="M21 30h16M21 38h10"/>` },
  { id: "curl", name: "Turning page", line: "A page lifting at the corner: the reader's page turn, in one shape.", svg: `<path ${S} d="M20 11h24a4 4 0 0 1 4 4v19"/><path ${S} d="M16 15v30a4 4 0 0 0 4 4h12"/><path ${S} d="M16 15a4 4 0 0 1 4-4"/><path d="M32 49c0-9 6-15 16-15-1 8-5 14-16 15z" fill="currentColor"/><path ${S} d="M23 24h17M23 32h9"/>` },
  { id: "n", name: "Serif N", line: "The initial in the app's own reading serif, set in a page.", svg: `<text x="32" y="46" text-anchor="middle" fill="currentColor" style="${SERIF};font-size:42px;font-weight:600">N</text><path ${S} stroke-width="2.6" d="M48 14v8h-8" opacity=".0"/>` },
  { id: "lock", name: "Keyhole page", line: "Privacy as the shape: a page with a keyhole.", svg: `<path ${S} d="M20 12h24a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"/><circle cx="32" cy="29" r="5" fill="currentColor"/><path d="M29.5 32h5l1.6 12h-8.2z" fill="currentColor"/>` },
];
const mk = (id: string, size: number, color = "#fff") => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="color:${color};display:block;flex-shrink:0">${MARKS.find((m) => m.id === id)!.svg}</svg>`;
const tile = (id: string, size: number, bg = `linear-gradient(160deg,#E07C99,${PINK} 55%,#C25876)`) => `<span style="width:${size}px;height:${size}px;flex-shrink:0;border-radius:${Math.round(size * 0.225)}px;corner-shape:squircle;display:grid;place-items:center;background:${bg};box-shadow:0 ${Math.round(size * 0.06)}px ${Math.round(size * 0.16)}px rgba(158,59,79,.28),inset 0 1px 0 rgba(255,255,255,.28)">${mk(id, Math.round(size * 0.66))}</span>`;
const word = (size: number, color = INK, serif = false) => `<span style="${serif ? SERIF + ";font-weight:600;letter-spacing:-.01em" : "font-weight:700;letter-spacing:-.04em"};font-size:${size}px;line-height:${size}px;color:${color}">Notables</span>`;

// ── Exploration board ──
const W1 = 1706, H1 = 1290;
const card = (m: (typeof MARKS)[number], rec: boolean) => `<div style="width:520px;height:480px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;background:#FDFCF9;box-shadow:0 0 0 1px ${rec ? PINK : "#E3DCCB"} inset${rec ? ",0 0 0 2px " + PINK : ""};padding:32px;display:flex;flex-direction:column">
<div style="display:flex;align-items:center;justify-content:space-between"><b style="font-size:20px">${m.name}</b>${rec ? `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:700;background:#FBEFF0;color:#9E3B4F">Recommended</span>` : ""}</div>
<div style="font-size:15px;line-height:21px;color:#6B6458;margin-top:6px;min-height:42px">${m.line}</div>
<div style="margin-top:22px;display:flex;align-items:center;gap:22px">${tile(m.id, 148)}<div style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;align-items:center;gap:12px"><span style="width:72px;height:72px;border-radius:16px;corner-shape:squircle;background:${PAPER};box-shadow:0 0 0 1px #E3DCCB inset;display:grid;place-items:center">${mk(m.id, 48, INK)}</span><span style="width:72px;height:72px;border-radius:16px;corner-shape:squircle;background:${INK};display:grid;place-items:center">${mk(m.id, 48, "#fff")}</span></div><div style="display:flex;align-items:flex-end;gap:12px">${tile(m.id, 48)}${tile(m.id, 32)}${tile(m.id, 20)}</div></div></div>
<div style="margin-top:auto;padding-top:22px;border-top:1px solid #EFEBE2;display:flex;align-items:center;gap:12px">${tile(m.id, 36)}${word(26)}</div>
</div>`;
const explore = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:#9E3B4F">BRAND</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">Notables logo: six directions</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:980px">Every mark is one stroke weight on a 64 grid, one colour, and has to survive at 20px, on paper, on ink, and as the app icon. Pink stays the brand colour; the page is the idea.</p></div>
${MARKS.map((m, i) => `<div style="position:absolute;left:${45 + (i % 3) * 548}px;top:${240 + Math.floor(i / 3) * 504}px">${card(m, m.id === "curl")}</div>`).join("")}`;

// ── System board for the recommended mark ──
const W2 = 1706, H2 = 1010, R = "curl";
const grid = (x: number, y: number, label: string, inner: string, w: number, h: number, bg: string, fg = "#6B6458") => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:${bg};${bg === "#FDFCF9" ? "box-shadow:0 0 0 1px #E3DCCB inset;" : ""}display:flex;align-items:center;justify-content:center">${inner}<span style="position:absolute;left:20px;top:16px;font-size:13px;font-weight:600;color:${fg}">${label}</span></div>`;
const system = `<div style="position:absolute;left:64px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:#9E3B4F">BRAND</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">The turning page</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:900px">One page with a lifted corner: a note you keep and a book you can publish, and the same turn the reader makes. Wordmark in the app's sans, tight and bold.</p></div>
${grid(64, 210, "App icon", tile(R, 300), 520, 420, "#EFE9DA")}
${grid(608, 210, "Lockup on paper", `<span style="display:flex;align-items:center;gap:20px">${tile(R, 96)}${word(64)}</span>`, 1034, 200, "#FDFCF9")}
${grid(608, 430, "Serif lockup (editorial, Books)", `<span style="display:flex;align-items:center;gap:20px">${tile(R, 80)}${word(58, INK, true)}</span>`, 506, 200, "#FDFCF9")}
${grid(1136, 430, "On ink", `<span style="display:flex;align-items:center;gap:18px">${tile(R, 80)}${word(52, "#fff")}</span>`, 506, 200, INK, "#A8A194")}
${grid(64, 656, "Sizes", `<span style="display:flex;align-items:flex-end;gap:28px">${[128, 64, 48, 32, 24, 16].map((s) => tile(R, s)).join("")}</span>`, 760, 200, "#FDFCF9")}
${grid(848, 656, "One colour", `<span style="display:flex;align-items:center;gap:36px"><span style="width:96px;height:96px;border-radius:22px;corner-shape:squircle;background:${PINK};display:grid;place-items:center">${mk(R, 64)}</span>${mk(R, 80, INK)}${mk(R, 80, PINK)}</span>`, 440, 200, "#FDFCF9")}
${grid(1312, 656, "On a photo or pink", `<span style="display:flex;align-items:center;gap:18px">${mk(R, 64)}${word(40, "#fff")}</span>`, 330, 200, `linear-gradient(160deg,#E07C99,${PINK} 60%,#B94E6D)`, "rgba(255,255,255,.8)")}
<div style="position:absolute;left:64px;top:900px;font-size:15px;color:#6B6458;max-width:1500px">Clear space: half the mark's height on every side. Smallest use: 16px as the tile. Never recolour the tile outside the pink gradient, and never set the wordmark in serif inside the app, only on Books surfaces.</div>`;

const files: Record<string, string> = {
  LogoExplore: page(W1, H1, "Brand · Logo directions", explore),
  LogoSystem: page(W2, H2, "Brand · Logo system", system),
};
for (const [n, h] of Object.entries(files)) writeFileSync(`${OUT}/${n}.dc.html`, h);
console.log(Object.keys(files).join(" "));
