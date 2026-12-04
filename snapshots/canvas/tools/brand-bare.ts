import { writeFileSync } from "node:fs";
import { markG } from "./brand3.ts";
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
const word = (s: number, c = INK) => `<span style="${GEO};font-weight:500;letter-spacing:-.02em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const box = (x: number, y: number, w: number, h: number, label: string, inner: string, bg = "#fff", fg = MUTED) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:${bg};${bg === "#fff" ? "box-shadow:0 0 0 1px #E3DCCB inset;" : ""}display:flex;align-items:center;justify-content:center;overflow:hidden">${inner}<span style="position:absolute;left:20px;top:16px;font-size:13px;font-weight:600;color:${fg}">${label}</span></div>`;
const W = 1706;
// the OS-supplied shape: a plain ground fills the canvas, the mark floats on it. No second container inside it.
const osIcon = (s: number, shape: "ios" | "circle" | "square", bg: string, mark: string) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;display:grid;place-items:center;background:${bg};${shape === "circle" ? "border-radius:50%" : shape === "ios" ? `border-radius:${Math.round(s * 0.225)}px;corner-shape:squircle` : `border-radius:${Math.round(s * 0.1)}px`};box-shadow:0 0 0 1px rgba(40,30,0,.08) inset">${mark}</span>`;
const tabIcon = (s: number) => markG(s);
const tab = (dark: boolean, active: boolean, title: string) => `<div style="height:36px;width:230px;box-sizing:border-box;padding:0 12px;border-radius:10px 10px 0 0;display:flex;align-items:center;gap:8px;font-size:13px;color:${dark ? (active ? "#fff" : "#B7B2A6") : active ? INK : MUTED};background:${active ? (dark ? "#35302D" : "#FFFFFF") : "transparent"}">${tabIcon(16)}<span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</span><span style="font-size:15px;opacity:.6">×</span></div>`;
const strip = (dark: boolean) => `<div style="width:560px;box-sizing:border-box;background:${dark ? "#1F1B19" : "#E4DED0"};padding:10px 12px 0;border-radius:14px 14px 0 0;display:flex;gap:2px;align-items:flex-end"><span style="display:flex;gap:6px;margin:0 14px 12px 4px"><i style="width:11px;height:11px;border-radius:50%;background:#EC6A5E"></i><i style="width:11px;height:11px;border-radius:50%;background:#F4BF4F"></i><i style="width:11px;height:11px;border-radius:50%;background:#61C554"></i></span>${tab(dark, true, "Notables")}${tab(dark, false, "The Salt Road · Notables")}</div><div style="width:560px;height:46px;box-sizing:border-box;padding:0 16px;background:${dark ? "#35302D" : "#FFFFFF"};display:flex;align-items:center"><span style="height:28px;flex:1;border-radius:14px;background:${dark ? "#26211F" : "#F1ECDF"};display:flex;align-items:center;padding:0 14px;font-size:13px;color:${dark ? "#B7B2A6" : MUTED}">notables.app</span></div>`;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · THE MARK ON ITS OWN</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">No box around it</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1150px">The logo is the shape. It sits straight on white, paper, ink or a browser tab, with its colour in the strokes, the way Google's marks do. The diagonal, the page turning, passes in front of the two pages with a clean gap cut out of them, so it needs no tile to hold it together.</p></div>
${box(45, 250, 620, 470, "The mark", markG(330), "#fff")}
${box(689, 250, 972, 220, "Lockup", `<span style="display:flex;align-items:center;gap:26px">${markG(112)}${word(86)}</span>`)}
${box(689, 494, 474, 226, "On ink", `<span style="display:flex;align-items:center;gap:20px">${markG(84)}${word(60, "#fff")}</span>`, INK, "#A8A194")}
${box(1187, 494, 474, 226, "On paper", `<span style="display:flex;align-items:center;gap:20px">${markG(84)}${word(60)}</span>`, "#FFFDF8")}
${box(45, 744, 760, 300, "Sizes, bare", `<span style="display:flex;align-items:flex-end;gap:36px;margin-top:20px">${[128, 72, 48, 32, 24, 16].map((s) => markG(s)).join("")}</span>`)}
${box(829, 744, 832, 300, "App icons: the OS supplies the shape, the mark fills 70% of a plain ground", `<span style="display:flex;align-items:center;gap:30px;margin-top:26px">${osIcon(148, "ios", "linear-gradient(160deg,#FFF9F6,#FBEFF0)", markG(104))}${osIcon(148, "circle", "#fff", markG(100))}${osIcon(148, "ios", INK, markG(104))}${osIcon(148, "square", "#FBEFF0", markG(104))}</span>`)}
${box(45, 1068, 600, 190, "Browser tab, light", `<div style="margin-top:34px">${strip(false)}</div>`, "#F8F4EA")}
${box(669, 1068, 600, 190, "Browser tab, dark", `<div style="margin-top:34px">${strip(true)}</div>`, "#2A2522", "#A8A194")}
${box(1293, 1068, 368, 190, "Favicon, real size", `<span style="display:flex;align-items:flex-end;gap:22px;margin-top:24px">${markG(16)}${markG(32)}${markG(48)}</span>`)}
<div style="position:absolute;left:45px;top:1280px;font-size:15px;line-height:22px;color:${MUTED};max-width:1600px">Rules: never place the mark inside a coloured or outlined tile. On a platform that crops icons, supply a plain ground (white, blush or ink) and let the mark fill about 70% of it. Smallest use: 16px. One-colour use: all three strokes in ink or white, same gap.</div>`;
writeFileSync(OUT + "BrandBare.dc.html", page(W, 1340, "Brand · The mark with no container", body));
console.log("ok");
