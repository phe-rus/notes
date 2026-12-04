import { writeFileSync } from "node:fs";
import { depthA, depthB, depthC } from "./brand5.ts";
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
const word = (s: number, c = INK) => `<span style="font-weight:700;letter-spacing:-.04em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const ground = (s: number, m: string, dark = false) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;border-radius:${Math.round(s * 0.225)}px;corner-shape:squircle;display:grid;place-items:center;background:${dark ? "linear-gradient(160deg,#3A3431,#1F1B19)" : "linear-gradient(160deg,#FFFFFF,#F1EDE8)"};box-shadow:${dark ? "0 0 0 1px rgba(255,255,255,.1) inset" : "0 0 0 1px rgba(40,30,0,.07) inset"},0 ${Math.round(s * 0.04)}px ${Math.round(s * 0.12)}px rgba(40,30,0,.12)">${m}</span>`;
const D = [
  { k: "A", name: "A · Fanned sheets", tag: "Notebook → book", line: "Three sheets fanned like pages: amber, coral and the pink pad in front. The depth says notebook, and the fan hints at a book opening.", f: depthA },
  { k: "B", name: "B · Glass page-turn", tag: "The Books half", line: "The pad with its corner turned over as a glassy layer, one amber sheet behind. Our page-turn, as depth.", f: depthB },
  { k: "C", name: "C · Pad and bookmark", tag: "Pad, bookmark, two sheets", line: "The pad on a coral sheet with an amber bookmark ribbon: a note on one side, a book on the other. The ribbon is the ownable detail.", f: depthC },
];
const col = (d: (typeof D)[0], i: number) => `<div style="position:absolute;left:${45 + i * 548}px;top:290px;width:520px;height:800px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 ${d.k === "C" ? 2 : 1}px ${d.k === "C" ? PINK : "#E3DCCB"} inset;padding:30px;display:flex;flex-direction:column;align-items:center">
<div style="width:100%"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">${d.name}</b>${d.k === "C" ? `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:700;background:#FBEFF0;color:${ROSE}">My pick</span>` : ""}</div><div style="font-size:13px;font-weight:600;color:${ROSE};margin-top:2px">${d.tag}</div><div style="font-size:15px;line-height:21px;color:${MUTED};margin-top:8px;min-height:84px">${d.line}</div></div>
<div style="height:250px;display:grid;place-items:center;margin-top:6px">${ground(230, d.f(168))}</div>
<div style="height:150px;display:grid;place-items:center">${d.f(120)}</div>
<div style="display:flex;align-items:flex-end;gap:16px;margin-top:6px">${ground(64, d.f(46))}${ground(40, d.f(29))}${d.f(24)}${d.f(16)}</div>
<div style="margin-top:20px;padding-top:18px;border-top:1px solid #EFEBE2;width:100%;display:flex;align-items:center;gap:12px;justify-content:center">${d.f(48)}${word(34)}</div>
<div style="margin-top:16px;height:60px;width:100%;box-sizing:border-box;border-radius:16px;background:#1F1B19;display:flex;align-items:center;gap:12px;justify-content:center">${ground(40, d.f(29), true)}${word(24, "#fff")}</div></div>`;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · DEPTH, OUR OWN</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">The notepad, with depth</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1200px">What reads well in that reference is soft, glassy layering on a light ground. We keep that quality but build it from things only Notables has: the ruled notepad with its pink header, fanned sheets that turn a notebook into a book, and a bookmark. No letter badge and no stepped page, so it can't be mistaken for another app.</p></div>
${D.map(col).join("")}
<div style="position:absolute;left:45px;top:1112px;font-size:15px;line-height:22px;color:${MUTED};max-width:1600px">Each is shown as an app icon on a light ground (the platform shape), the mark alone, at 64 / 40 / 24 / 16px, a lockup and on dark. The same drawing is used at every size here; at 24px and below the back sheets blur into a shadow, so a simplified small-size cut (pad only, plus the ribbon in C) would be the next step.</div>`;
writeFileSync(OUT + "BrandDepth.dc.html", page(1706, 1170, "Brand · Depth directions", body));
console.log("ok");
