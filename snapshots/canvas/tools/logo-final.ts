// The logo: glass N over layered bands, N at the left start. Chosen 2026-12-04 from the "from zero" exploration.
import { writeFileSync } from "node:fs";
const OUT = new URL("../project/", import.meta.url).pathname;
const INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458", ROSE = "#9E3B4F";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const GEO = "font-family:'Google Sans','Product Sans','Plus Jakarta Sans','Outfit','Nunito Sans',-apple-system,BlinkMacSystemFont,'SF Pro Rounded','Segoe UI',sans-serif";
export const logo = (s: number, id: string) => `<svg width="${s}" height="${s}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0"><defs><clipPath id="${id}c"><rect width="200" height="200" rx="46"/></clipPath><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#${id}c)"><rect width="200" height="200" fill="#F3A9BF"/><rect y="42" width="200" height="50" fill="#E88DA9"/><rect y="92" width="200" height="50" fill="#D16988"/><rect y="142" width="200" height="58" fill="#A94560"/><rect width="200" height="56" fill="url(#${id}h)"/></g><svg x="4" y="36" width="128" height="128" viewBox="0 0 100 100"><g stroke-linejoin="round" stroke-width="6"><path opacity=".85" d="M25 77 V23 H40 V77 Z" fill="#fff" stroke="#fff"/><path opacity=".6" d="M28 23 H42 L73 77 H59 Z" fill="#fff" stroke="#fff"/><path opacity=".9" d="M60 77 V23 H75 V77 Z" fill="#fff" stroke="#fff"/></g></svg></svg>`;
const word = (s: number, c = INK) => `<span style="${GEO};font-weight:500;letter-spacing:-.02em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const box = (x: number, y: number, w: number, h: number, label: string, inner: string, bg = "#fff", fg = MUTED) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:${bg};${bg === "#fff" ? "box-shadow:0 0 0 1px #E3DCCB inset;" : ""}display:flex;align-items:center;justify-content:center;overflow:hidden">${inner}<span style="position:absolute;left:20px;top:16px;font-size:13px;font-weight:600;color:${fg}">${label}</span></div>`;
const W = 1706, H = 1030;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · THE LOGO</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">Notables</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1150px">A glass N laid over a stack of pages. The N sits at the start of the tile, the way the raised tile sits in the reference, and the layers show through it.</p></div>
${box(45, 230, 620, 620, "The mark", logo(440, "h"))}
${box(689, 230, 972, 200, "Lockup", `<span style="display:flex;align-items:center;gap:26px">${logo(112, "l1")}${word(86)}</span>`)}
${box(689, 454, 474, 200, "On ink", `<span style="display:flex;align-items:center;gap:20px">${logo(84, "l2")}${word(60, "#fff")}</span>`, INK, "#A8A194")}
${box(1187, 454, 474, 200, "On paper", `<span style="display:flex;align-items:center;gap:20px">${logo(84, "l3")}${word(60)}</span>`, "#FFFDF8")}
${box(689, 678, 972, 172, "Sizes", `<span style="display:flex;align-items:flex-end;gap:34px;margin-top:22px">${[96, 64, 48, 32, 24, 16].map((s, i) => logo(s, "s" + i)).join("")}</span>`)}
<div style="position:absolute;left:45px;top:880px;font-size:15px;line-height:22px;color:${MUTED};max-width:1600px">Not yet swapped into the site, web app or locked screens, which still carry the earlier notepad mark. Open: a flat one-colour version for favicon and tab below 24px.</div>`;
writeFileSync(OUT + "LogoFinal.dc.html", `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Brand · The logo</title></head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width:${W}px;height:${H}px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:${BG};color:${INK};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:24px">
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${W},"height":${H}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`);
console.log("ok");
