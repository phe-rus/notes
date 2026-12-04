// Brand exploration: Google-style logo approach. Geometric round-ended strokes, colour carried by the shape itself
// (gradient or flat family colours), shown on white with no coloured tile, friendly geometric sans.
import { writeFileSync } from "node:fs";
const OUT = new URL("../project/", import.meta.url).pathname;
const PINK = "#D16988", ROSE = "#9E3B4F", INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const GEO = "font-family:'Google Sans','Product Sans','Plus Jakarta Sans','Outfit','Nunito Sans',-apple-system,BlinkMacSystemFont,'SF Pro Rounded','Segoe UI',sans-serif";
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
// Three strokes with round caps: left stem, right stem, diagonal. Same stroke weight, so it reads as one friendly shape.
type V = "warm" | "spectrum" | "flat" | "mono";
const STOPS: Record<string, [string, number][]> = {
  warm: [["#C25876", 0], ["#D16988", 0.3], ["#E8765F", 0.65], ["#F2A65A", 1]],
  spectrum: [["#D16988", 0], ["#7A5BB5", 0.2], ["#4B7BB5", 0.4], ["#2F7F78", 0.58], ["#248A3D", 0.74], ["#B5731F", 0.88], ["#C4572F", 1]],
};
let gid = 0;
const mark = (v: V, size: number, mono = "#fff") => {
  const id = `ntg${v}${gid++}`;
  const g = STOPS[v];
  const defs = g ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="10" y1="52" x2="54" y2="12">${g.map(([c, o]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient></defs>` : "";
  const c = (part: "l" | "d" | "r") => (v === "flat" ? { l: "#4B7BB5", d: "#D16988", r: "#248A3D" }[part] : g ? `url(#${id})` : mono);
  const sw = `stroke-width="10" stroke-linecap="round" fill="none"`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:block;flex-shrink:0">${defs}<path d="M15 17V47" stroke="${c("l")}" ${sw}/><path d="M49 17V47" stroke="${c("r")}" ${sw}/><path d="M15 17L49 47" stroke="${c("d")}" ${sw}/></svg>`;
};
const word = (s: number, c = INK) => `<span style="${GEO};font-weight:500;letter-spacing:-.02em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const chip = (s: number, v: V, bg = "#fff", ring = true, dark = false) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:${Math.round(s * 0.28)}px;corner-shape:squircle;background:${bg};display:grid;place-items:center;${ring ? `box-shadow:0 0 0 1px ${dark ? "rgba(255,255,255,.12)" : "#E3DCCB"} inset,0 ${Math.round(s * 0.04)}px ${Math.round(s * 0.12)}px rgba(40,30,0,.1)` : ""}">${mark(v, Math.round(s * 0.62))}</span>`;
const W = 1706, H = 1230;
const names: Record<string, [string, string]> = {
  warm: ["A · Warm gradient", "Pink flowing into coral and amber. One family of hues, so it stays Notables, but it glows the way Google's new gradient marks do."],
  spectrum: ["B · The seven kinds", "A single gradient that passes through every note type's colour: books, canvases, passes, dates, sheets, forms, drawings."],
  flat: ["C · Three solid colours", "Like Workspace icons: each stroke takes a note colour. Blue, pink and green, flat, no gradient."],
};
const card = (v: "warm" | "spectrum" | "flat", rec: boolean) => `<div style="width:520px;height:640px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 ${rec ? 2 : 1}px ${rec ? PINK : "#E3DCCB"} inset;padding:30px;display:flex;flex-direction:column">
<div style="display:flex;align-items:center;justify-content:space-between"><b style="font-size:20px">${names[v][0]}</b>${rec ? `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:700;background:#FBEFF0;color:${ROSE}">Recommended</span>` : ""}</div>
<div style="font-size:15px;line-height:21px;color:${MUTED};margin-top:6px;min-height:63px">${names[v][1]}</div>
<div style="height:220px;display:grid;place-items:center">${mark(v, 190)}</div>
<div style="display:flex;align-items:center;gap:18px;justify-content:center;margin-top:6px">${chip(96, v)}${chip(64, v)}${chip(40, v)}<span style="width:96px;height:96px;border-radius:26px;corner-shape:squircle;background:#1F1B19;display:grid;place-items:center">${mark(v, 60)}</span></div>
<div style="margin-top:auto;padding-top:20px;border-top:1px solid #EFEBE2;display:flex;align-items:center;gap:12px">${mark(v, 40)}${word(32)}</div></div>`;
const rec: "warm" | "spectrum" | "flat" = "warm";
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · EXPLORATION</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">A Google-style Notables logo</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1100px">What carries over from Google's recent marks: three simple round-ended strokes of one weight, the colour living in the shape (no coloured tile behind it), a white ground, and a friendly geometric sans for the name. The page-turn is now the diagonal: the stroke that connects two pages.</p></div>
${(["warm", "spectrum", "flat"] as const).map((v, i) => `<div style="position:absolute;left:${45 + i * 548}px;top:290px">${card(v, v === rec)}</div>`).join("")}
<div style="position:absolute;left:45px;top:960px;width:1616px;height:230px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;padding:26px 32px;display:flex;gap:48px;align-items:center"><div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start"><span style="display:flex;align-items:center;gap:14px">${mark("warm", 64)}${word(52)}</span><span style="display:flex;align-items:center;gap:14px;font-size:13px;color:${MUTED}">${chip(32, "warm")}${chip(24, "warm")}${chip(16, "warm", "#fff", false)}<span>tab and favicon, flat on white</span></span></div><div style="flex:1;font-size:15px;line-height:22px;color:#4A453C"><b style="display:block;margin-bottom:6px">Why A</b>The gradient keeps one hue family, so the logo reads as Notables even at 16px. B is the most meaningful (every kind of note in one mark) but turns busy small. C is the friendliest and the most "Google", yet puts three unrelated colours on the brand and loses the pink. The wordmark is set in a Google-Sans-style geometric sans; the real font still has to be chosen and licensed (Plus Jakarta Sans, Outfit or Figtree are free options).</div></div>`;
writeFileSync(OUT + "BrandGoogleStyle.dc.html", page(W, H, "Brand · Google-style direction", body));
console.log("ok");
