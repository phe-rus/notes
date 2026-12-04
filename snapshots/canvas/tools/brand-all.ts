// One board that puts every logo direction side by side.
import { writeFileSync } from "node:fs";
import { markSvg } from "./brand.ts";
import { markN } from "./brand2.ts";
const OUT = new URL("../project/", import.meta.url).pathname;
const PINK = "#D16988", ROSE = "#9E3B4F", INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const GEO = "font-family:'Google Sans','Product Sans','Plus Jakarta Sans','Outfit','Nunito Sans',-apple-system,BlinkMacSystemFont,'SF Pro Rounded','Segoe UI',sans-serif";
const GRAD = `linear-gradient(160deg,#E07C99,${PINK} 55%,#C25876)`;
const page = (w: number, h: number, title: string, body: string) => `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${title}</title></head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width:${w}px;height:${h}px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:${BG};color:${INK};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:24px">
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
const STOPS: Record<string, [string, number][]> = {
  warm: [["#C25876", 0], ["#D16988", 0.3], ["#E8765F", 0.65], ["#F2A65A", 1]],
  spectrum: [["#D16988", 0], ["#7A5BB5", 0.2], ["#4B7BB5", 0.4], ["#2F7F78", 0.58], ["#248A3D", 0.74], ["#B5731F", 0.88], ["#C4572F", 1]],
};
let gid = 0;
const gmark = (v: "warm" | "spectrum" | "flat", size: number) => {
  const id = `nta${v}${gid++}`, g = STOPS[v];
  const defs = g ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="10" y1="52" x2="54" y2="12">${g.map(([c, o]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient></defs>` : "";
  const c = (p: "l" | "d" | "r") => (v === "flat" ? { l: "#4B7BB5", d: "#D16988", r: "#248A3D" }[p] : `url(#${id})`);
  const sw = `stroke-width="10" stroke-linecap="round" fill="none"`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:block;flex-shrink:0">${defs}<path d="M15 17V47" stroke="${c("l")}" ${sw}/><path d="M49 17V47" stroke="${c("r")}" ${sw}/><path d="M15 17L49 47" stroke="${c("d")}" ${sw}/></svg>`;
};
type Logo = { name: string; tag: string; line: string; tile: (s: number) => string; bare: (s: number) => string; wordmark: (s: number) => string };
const pinkTile = (inner: (s: number) => string) => (s: number) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:${Math.round(s * 0.225)}px;corner-shape:squircle;display:grid;place-items:center;background:${GRAD};box-shadow:0 ${Math.round(s * 0.05)}px ${Math.round(s * 0.14)}px rgba(158,59,79,.26),inset 0 1px 0 rgba(255,255,255,.28)">${inner(Math.round(s * 0.68))}</span>`;
const whiteTile = (v: "warm" | "spectrum" | "flat") => (s: number) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:${Math.round(s * 0.28)}px;corner-shape:squircle;display:grid;place-items:center;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset,0 ${Math.round(s * 0.04)}px ${Math.round(s * 0.12)}px rgba(40,30,0,.1)">${gmark(v, Math.round(s * 0.62))}</span>`;
const sans = (s: number) => `<span style="font-weight:700;letter-spacing:-.04em;font-size:${s}px;line-height:${s}px;color:${INK}">Notables</span>`;
const geo = (s: number) => `<span style="${GEO};font-weight:500;letter-spacing:-.02em;font-size:${s}px;line-height:${s}px;color:${INK}">Notables</span>`;
const LOGOS: Logo[] = [
  { name: "1 · Turning page", tag: "In the app today", line: "A note with a lifting corner. Reads as a document icon first.", tile: pinkTile((s) => markSvg(s)), bare: (s) => markSvg(s, PINK), wordmark: sans },
  { name: "2 · The N that turns", tag: "Branding board v1", line: "Two upright pages and a turning one make an N. Pink tile, one colour.", tile: pinkTile((s) => markN(s)), bare: (s) => markN(s, PINK), wordmark: sans },
  { name: "3 · Warm gradient N", tag: "Google-style A · my pick", line: "Round-ended strokes, pink flowing into coral and amber, on white.", tile: whiteTile("warm"), bare: (s) => gmark("warm", s), wordmark: geo },
  { name: "4 · Seven kinds N", tag: "Google-style B", line: "One gradient through every note type's colour. Most meaning, busiest.", tile: whiteTile("spectrum"), bare: (s) => gmark("spectrum", s), wordmark: geo },
  { name: "5 · Three colours N", tag: "Google-style C", line: "Blue, pink and green strokes, flat. Friendliest, but loses the pink.", tile: whiteTile("flat"), bare: (s) => gmark("flat", s), wordmark: geo },
];
const col = (l: Logo, i: number) => `<div style="position:absolute;left:${45 + i * 324}px;top:250px;width:304px;height:775px;box-sizing:border-box;border-radius:26px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 ${i === 2 ? 2 : 1}px ${i === 2 ? PINK : "#E3DCCB"} inset;padding:22px 22px;display:flex;flex-direction:column;align-items:center">
<div style="width:100%"><b style="font-size:18px">${l.name}</b><div style="font-size:13px;font-weight:600;color:${ROSE};margin-top:2px">${l.tag}</div><div style="font-size:14px;line-height:20px;color:${MUTED};margin-top:8px;min-height:60px">${l.line}</div></div>
<div style="margin-top:14px">${l.tile(200)}</div>
<div style="margin-top:26px;display:grid;place-items:center;height:130px">${l.bare(110)}</div>
<div style="margin-top:6px;display:flex;align-items:flex-end;gap:14px">${l.tile(64)}${l.tile(40)}${l.tile(24)}${l.tile(16)}</div>
<div style="margin-top:18px;display:flex;align-items:center;gap:10px;width:100%;justify-content:center;padding-top:18px;border-top:1px solid #EFEBE2">${l.tile(44)}${l.wordmark(28)}</div>
<div style="margin-top:16px;display:flex;align-items:center;gap:10px;height:56px;width:100%;box-sizing:border-box;padding:0 16px;border-radius:14px;background:#1F1B19;justify-content:center">${l.bare(30)}<span style="${i < 2 ? "font-weight:700;letter-spacing:-.04em" : GEO + ";font-weight:500;letter-spacing:-.02em"};font-size:22px;color:#fff">Notables</span></div>
</div>`;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · ALL LOGOS</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">Every logo direction, side by side</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1200px">Each one shown as a large app icon, the mark alone, the 64 / 40 / 24 / 16px sizes, a lockup on white and a lockup on dark. The pink outline is my recommendation. Earlier concepts (folded page, ribbon, two leaves, serif N, keyhole) are on the "Logo directions" board.</p></div>
${LOGOS.map(col).join("")}`;
writeFileSync(OUT + "BrandAllLogos.dc.html", page(1706, 1070, "Brand · All logos side by side", body));
console.log("ok");
