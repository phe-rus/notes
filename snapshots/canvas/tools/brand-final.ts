import { writeFileSync } from "node:fs";
import { padFinal } from "./brand4.ts";
const OUT = new URL("../project/", import.meta.url).pathname;
const PINK = "#D16988", ROSE = "#9E3B4F", INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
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
const M = padFinal;
const word = (s: number, c = INK) => `<span style="font-weight:700;letter-spacing:-.04em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const box = (x: number, y: number, w: number, h: number, label: string, inner: string, bg = "#fff", fg = MUTED) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:${bg};${bg === "#fff" ? "box-shadow:0 0 0 1px #E3DCCB inset;" : ""}display:flex;align-items:center;justify-content:center;overflow:hidden">${inner}<span style="position:absolute;left:20px;top:16px;font-size:13px;font-weight:600;color:${fg}">${label}</span></div>`;
const os = (s: number, shape: "ios" | "circle", bg: string, m: string) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;display:grid;place-items:center;background:${bg};border-radius:${shape === "circle" ? "50%" : Math.round(s * 0.225) + "px"};${shape === "ios" ? "corner-shape:squircle;" : ""}box-shadow:0 0 0 1px rgba(40,30,0,.08) inset">${m}</span>`;
const tab = (dark: boolean, active: boolean, t: string) => `<div style="height:36px;width:230px;box-sizing:border-box;padding:0 12px;border-radius:10px 10px 0 0;display:flex;align-items:center;gap:8px;font-size:13px;color:${dark ? (active ? "#fff" : "#B7B2A6") : active ? INK : MUTED};background:${active ? (dark ? "#35302D" : "#FFFFFF") : "transparent"}">${M(16)}<span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t}</span><span style="font-size:15px;opacity:.6">×</span></div>`;
const strip = (dark: boolean) => `<div style="width:540px;box-sizing:border-box;background:${dark ? "#1F1B19" : "#E4DED0"};padding:10px 12px 0;border-radius:14px 14px 0 0;display:flex;gap:2px;align-items:flex-end"><span style="display:flex;gap:6px;margin:0 14px 12px 4px"><i style="width:11px;height:11px;border-radius:50%;background:#EC6A5E"></i><i style="width:11px;height:11px;border-radius:50%;background:#F4BF4F"></i><i style="width:11px;height:11px;border-radius:50%;background:#61C554"></i></span>${tab(dark, true, "Notables")}${tab(dark, false, "The Salt Road · Notables")}</div><div style="width:540px;height:46px;box-sizing:border-box;padding:0 16px;background:${dark ? "#35302D" : "#FFFFFF"};display:flex;align-items:center"><span style="height:28px;flex:1;border-radius:14px;background:${dark ? "#26211F" : "#F1ECDF"};display:flex;align-items:center;padding:0 14px;font-size:13px;color:${dark ? "#B7B2A6" : MUTED}">notables.app</span></div>`;
const grid = `<svg width="400" height="400" viewBox="0 0 64 66" style="display:block"><rect width="64" height="66" fill="#fff"/>${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 4} 0V64M0 ${i * 4}H64" stroke="#EFEBE2" stroke-width=".16"/>`).join("")}<path d="M17 4H47Q55 4 55 12V52Q55 60 47 60H17Q9 60 9 52V12Q9 4 17 4Z" fill="${PINK}" fill-opacity=".3" stroke="${ROSE}" stroke-width=".35"/><path d="M14 26H50V52Q50 55 47 55H17Q14 55 14 52Z" fill="#fff" stroke="${ROSE}" stroke-width=".35"/><path d="M21 34H43M21 42H43M21 50H33" stroke="${ROSE}" stroke-width=".5" stroke-dasharray="1 1"/><text x="9" y="63" font-size="2" fill="${ROSE}" font-family="ui-monospace,Menlo,monospace">header 22 · frame 5 · lines 3.2 · corner 8</text></svg>`;
const dont = (b: string, l: string) => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div style="width:110px;height:110px;border-radius:20px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;display:grid;place-items:center;position:relative">${b}<span style="position:absolute;right:7px;top:7px;width:20px;height:20px;border-radius:50%;background:#FBE4E4;color:#C0392B;display:grid;place-items:center;font-size:13px;font-weight:700">×</span></div><span style="font-size:13px;line-height:18px;color:${MUTED};text-align:center;max-width:120px">${l}</span></div>`;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · THE LOGO</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">The Notables notepad</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1150px">A sheet of ruled paper under a pink header: the one thing every note, sheet and book here starts as. It stands on its own, with its colour in the shape, and it is only ever put in a tile when a platform forces one.</p></div>
${box(45, 250, 560, 470, "The mark", M(320))}
${box(629, 250, 1032, 210, "Primary lockup", `<span style="display:flex;align-items:center;gap:26px">${M(112)}${word(84)}</span>`)}
${box(629, 484, 506, 236, "On ink", `<span style="display:flex;align-items:center;gap:20px">${M(84)}${word(60, "#fff")}</span>`, INK, "#A8A194")}
${box(1159, 484, 502, 236, "One colour", `<span style="display:flex;align-items:center;gap:30px">${M(84, INK)}${M(84, PINK)}<span style="display:grid;place-items:center;width:110px;height:110px;border-radius:24px;background:${PINK};corner-shape:squircle">${M(70, "#fff")}</span></span>`, "#FFFDF8")}
${box(45, 744, 480, 440, "Construction", grid)}
${box(549, 744, 560, 220, "Sizes", `<span style="display:flex;align-items:flex-end;gap:28px;margin-top:18px">${[96, 64, 40, 24, 16].map((s) => M(s)).join("")}</span>`)}
${box(1133, 744, 528, 220, "App icons (OS shape, plain ground)", `<span style="display:flex;gap:22px;margin-top:22px">${os(120, "ios", "linear-gradient(160deg,#FFF9F6,#FBEFF0)", M(82))}${os(120, "circle", "#fff", M(80))}${os(120, "ios", INK, M(82))}</span>`)}
${box(549, 988, 556, 196, "Please don't", `<span style="display:flex;gap:18px;margin-top:22px">${dont(`<span style="transform:rotate(-14deg);display:block">${M(60)}</span>`, "Tilt it")}${dont(`<span style="display:block;padding:10px;border-radius:14px;background:#4B7BB5">${M(40, "#fff")}</span>`, "Recolour or box it")}${dont(`<span style="display:flex;align-items:center;gap:4px">${M(24)}<b style="font-size:11px;font-weight:300;letter-spacing:2px">NOTABLES</b></span>`, "Re-letter it")}</span>`)}
${box(1129, 988, 532, 196, "Favicon, real size", `<span style="display:flex;align-items:flex-end;gap:22px;margin-top:20px">${M(16)}${M(32)}${M(48)}</span>`)}
${box(45, 1208, 590, 200, "Browser tab, light", `<div style="margin-top:34px">${strip(false)}</div>`, "#F8F4EA")}
${box(659, 1208, 590, 200, "Browser tab, dark", `<div style="margin-top:34px">${strip(true)}</div>`, "#2A2522", "#A8A194")}
<div style="position:absolute;left:1273px;top:1208px;width:388px;height:200px;box-sizing:border-box;padding:20px 24px;border-radius:24px;corner-shape:squircle;background:${INK};color:#E8E2D4;font-size:14px;line-height:21px"><b style="display:block;margin-bottom:8px;color:#fff">Rules</b>Clear space: one band height. Smallest: 16px, full mark. Tab and favicon: the bare mark, no tile. Where an OS crops icons, supply a plain ground and fill 70%. Wordmark: bold sans, tracking −4%. Colour only from the brand gradient, ink, or white.</div>`;
writeFileSync(OUT + "BrandLogo.dc.html", page(1706, 1450, "Brand · The logo", body));
console.log("ok");
