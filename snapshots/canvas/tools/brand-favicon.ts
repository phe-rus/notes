import { writeFileSync } from "node:fs";
import { padFinal } from "./brand4.ts";
const OUT = new URL("../project/", import.meta.url).pathname;
const PINK = "#D16988", ROSE = "#9E3B4F", INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const MONO = "font-family:ui-monospace,'SF Mono',Menlo,monospace";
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
// favicon crop: trims the empty margin so the pad fills the tab icon
const F = (s: number, c = "") => M(s, c).replace('viewBox="0 0 64 64"', 'viewBox="7 2 50 60"');
const word = (s: number, c = INK) => `<span style="font-weight:700;letter-spacing:-.04em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const box = (x: number, y: number, w: number, h: number, label: string, inner: string, bg = "#fff", fg = MUTED) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:${bg};${bg === "#fff" ? "box-shadow:0 0 0 1px #E3DCCB inset;" : ""}display:flex;align-items:center;justify-content:center;overflow:hidden">${inner}<span style="position:absolute;left:20px;top:16px;font-size:13px;font-weight:600;color:${fg}">${label}</span></div>`;
const tab = (dark: boolean, active: boolean, t: string) => `<div style="height:36px;width:230px;box-sizing:border-box;padding:0 12px;border-radius:10px 10px 0 0;display:flex;align-items:center;gap:8px;font-size:13px;color:${dark ? (active ? "#fff" : "#B7B2A6") : active ? INK : MUTED};background:${active ? (dark ? "#35302D" : "#FFFFFF") : "transparent"}">${F(16)}<span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t}</span><span style="font-size:15px;opacity:.6">×</span></div>`;
const strip = (dark: boolean) => `<div style="width:560px;box-sizing:border-box;background:${dark ? "#1F1B19" : "#E4DED0"};padding:10px 12px 0;border-radius:14px 14px 0 0;display:flex;gap:2px;align-items:flex-end"><span style="display:flex;gap:6px;margin:0 14px 12px 4px"><i style="width:11px;height:11px;border-radius:50%;background:#EC6A5E"></i><i style="width:11px;height:11px;border-radius:50%;background:#F4BF4F"></i><i style="width:11px;height:11px;border-radius:50%;background:#61C554"></i></span>${tab(dark, true, "Notables")}${tab(dark, false, "The Salt Road · Notables")}</div><div style="width:560px;height:46px;box-sizing:border-box;padding:0 16px;background:${dark ? "#35302D" : "#FFFFFF"};display:flex;align-items:center"><span style="height:28px;flex:1;border-radius:14px;background:${dark ? "#26211F" : "#F1ECDF"};display:flex;align-items:center;padding:0 14px;font-size:13px;color:${dark ? "#B7B2A6" : MUTED}">notables.app</span></div>`;
const zoom = (s: number) => `<div style="display:flex;flex-direction:column;align-items:center;gap:12px"><div style="display:flex;align-items:flex-end;gap:16px"><span style="display:block">${F(s)}</span><span style="display:block">${F(s * 5)}</span></div><span style="font-size:13px;color:${MUTED}">${s}px, actual and 5×</span></div>`;
const og = `<div style="width:600px;height:315px;border-radius:14px;background:#FFFDF8;position:relative;overflow:hidden;box-shadow:0 12px 32px rgba(158,59,79,.18),0 0 0 1px #E3DCCB inset"><div style="position:absolute;right:-30px;top:-20px;opacity:.12">${M(380)}</div><div style="position:absolute;left:36px;top:34px;display:flex;align-items:center;gap:12px">${M(46)}${word(30)}</div><div style="position:absolute;left:36px;bottom:36px;max-width:420px"><div style="${SERIF};font-size:38px;line-height:42px;font-weight:500;color:${INK};letter-spacing:-.5px">Notes that stay yours.</div><div style="font-size:15px;color:${ROSE};margin-top:8px;font-weight:600">notables.app</div></div></div>`;
const snippet = `<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="mask-icon" href="/safari-pinned.svg" color="#D16988">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#F3EFE6">`;
const body = `<div style="position:absolute;left:64px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">Favicon and web assets</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1050px">The favicon is the bare notepad, no tile, cropped tight so it fills the tab. At 16px the header band and the three ruled lines are still visible. The SVG favicon works on light and dark tab strips because the mark is a solid pink-amber shape with a white page.</p></div>
${box(64, 250, 600, 190, "Browser tab, light", `<div style="margin-top:34px">${strip(false)}</div>`, "#F8F4EA")}
${box(688, 250, 600, 190, "Browser tab, dark", `<div style="margin-top:34px">${strip(true)}</div>`, "#2A2522", "#A8A194")}
${box(1312, 250, 330, 190, "At real size", `<span style="display:flex;align-items:flex-end;gap:20px;margin-top:24px">${F(16)}${F(32)}${F(48)}</span>`)}
${box(64, 464, 600, 290, "Small sizes, enlarged", `<span style="display:flex;gap:56px;margin-top:20px">${zoom(16)}${zoom(32)}</span>`)}
${box(688, 464, 600, 290, "Touch and install icons", `<span style="display:flex;gap:26px;align-items:flex-end;margin-top:20px"><span style="display:flex;flex-direction:column;align-items:center;gap:10px"><span style="width:150px;height:150px;border-radius:34px;corner-shape:squircle;background:linear-gradient(160deg,#FFF9F6,#FBEFF0);box-shadow:0 0 0 1px rgba(40,30,0,.08) inset;display:grid;place-items:center">${M(106)}</span><span style="font-size:13px;color:${MUTED}">Touch 180</span></span><span style="display:flex;flex-direction:column;align-items:center;gap:10px"><span style="width:150px;height:150px;border-radius:50%;background:#FFFDF8;box-shadow:0 0 0 1px rgba(40,30,0,.08) inset;display:grid;place-items:center;position:relative">${M(82)}<i style="position:absolute;inset:11px;border-radius:50%;border:1.5px dashed rgba(209,105,136,.5)"></i></span><span style="font-size:13px;color:${MUTED}">Maskable 512, safe zone</span></span></span>`)}
${box(1312, 464, 330, 290, "Safari pinned, mono", `<span style="display:flex;gap:26px;align-items:center;margin-top:20px">${F(96, "#000")}${F(52, "#000")}</span>`)}
${box(64, 778, 660, 400, "Social card · 1200×630", og)}
<div style="position:absolute;left:748px;top:778px;width:894px;height:400px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:${INK};padding:24px 28px;overflow:hidden"><div style="font-size:13px;font-weight:600;color:#A8A194;margin-bottom:12px">Files and head tags</div><pre style="${MONO};margin:0;font-size:14px;line-height:21px;color:#E8E2D4;white-space:pre-wrap">${snippet.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre><div style="${MONO};font-size:13px;line-height:20px;color:#A8A194;margin-top:14px">favicon.svg · favicon.ico (16, 32, 48) · apple-touch-icon.png 180 · icon-192.png · icon-512.png · maskable-512.png · safari-pinned.svg · og.png 1200×630</div></div>`;
writeFileSync(OUT + "BrandFavicon.dc.html", page(1706, 1230, "Brand · Favicon and web assets", body));
console.log("ok");
