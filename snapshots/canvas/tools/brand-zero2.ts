// Round two: 01 Arch N, 02 Layered tile, 03 Glass N, 05 n and caret, refined, plus three merges.
import { writeFileSync } from "node:fs";
import { archN, layered, glassN, caretN } from "./brand-zero.ts";
const OUT = new URL("../project/", import.meta.url).pathname;
const INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458", ROSE = "#9E3B4F", PINK = "#D16988", BLUSH = "#F6DDE6";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const GEO = "font-family:'Google Sans','Product Sans','Plus Jakarta Sans','Outfit','Nunito Sans',-apple-system,BlinkMacSystemFont,'SF Pro Rounded','Segoe UI',sans-serif";
const svg = (s: number, vb: string, inner: string) => `<svg width="${s}" height="${s}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0">${inner}</svg>`;
const tile = (s: number, bg: string, inner: string) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;display:grid;place-items:center;background:${bg};border-radius:${Math.round(s * 0.225)}px;corner-shape:squircle;box-shadow:0 0 0 1px rgba(40,30,0,.07) inset">${inner}</span>`;
const glass = (s: number, t = ["#F08FAE", PINK, ROSE]) => svg(s, "0 0 100 100", `<g stroke-linejoin="round" stroke-width="6"><path opacity=".82" d="M25 77 V23 H40 V77 Z" fill="${t[0]}" stroke="${t[0]}"/><path opacity=".8" d="M28 23 H42 L73 77 H59 Z" fill="${t[1]}" stroke="${t[1]}"/><path opacity=".85" d="M60 77 V23 H75 V77 Z" fill="${t[2]}" stroke="${t[2]}"/></g>`);

// layered tile with any mark in front (mark = inner svg paths in a 100 box)
const layeredWith = (s: number, id: string, mark: string, front = true) => svg(s, "0 0 200 200", `<defs>
<clipPath id="${id}c"><rect width="200" height="200" rx="46"/></clipPath>
<linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8688C"/><stop offset="1" stop-color="#B53A60"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="${id}s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="9" stdDeviation="8" flood-color="#5A1328" flood-opacity=".38"/></filter></defs>
<g clip-path="url(#${id}c)"><rect width="200" height="200" fill="#F3A9BF"/><rect y="42" width="200" height="50" fill="#E88DA9"/><rect y="92" width="200" height="50" fill="#D16988"/><rect y="142" width="200" height="58" fill="#A94560"/><rect width="200" height="56" fill="url(#${id}h)"/></g>
${front ? `<g filter="url(#${id}s)"><rect x="12" y="43" width="112" height="114" rx="26" fill="url(#${id}t)"/></g><rect x="12.6" y="43.6" width="110.8" height="112.8" rx="25.4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/><svg x="22" y="52" width="92" height="96" viewBox="0 0 100 100">${mark}</svg>` : `<svg x="4" y="36" width="128" height="128" viewBox="0 0 100 100">${mark}</svg>`}`);
const archPath = (fill: string) => `<path fill="${fill}" transform="translate(10 14.5) scale(.36) translate(-494 -570)" d="M494 768 V650 C494 598 522 570 568 570 C612 570 630 596 642 636 L652 672 L653 575 H715 L695 768 H625 L575 628 C572 622 568 620 565 620 C557 620 553 628 553 645 V768 Z"/>`;
const caretPath = (ink: string, caret: string) => `<g transform="translate(-5 0)"><path d="M30 76 V52 C30 38 38 31 50 31 C62 31 68 38 68 52 V76" fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><rect x="82" y="26" width="9" height="52" rx="4.5" fill="${caret}"/></g>`;
const nPath = `<path fill="#fff" d="M38 128 V76 H54 L70 106 V76 H86 V128 H70 L54 98 V128 Z" stroke="#fff" stroke-width="4" stroke-linejoin="round" transform="scale(.5) translate(4 -52)"/>`;

const word = (s: number, c = INK) => `<span style="${GEO};font-weight:500;letter-spacing:-.02em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
type Dir = { n: string; name: string; why: string; light: (s: number) => string; dark: (s: number) => string; ground?: string };
const dirs: Dir[] = [
	{ n: "01", name: "Arch N", why: "Flat, heavy, one colour. The most robust at 16px and the easiest to print, emboss or cut from vinyl. On ink the letter turns blush and the tile goes dark.", light: (s) => tile(s, BLUSH, archN(Math.round(s * 0.66))), dark: (s) => tile(s, INK, archN(Math.round(s * 0.66), BLUSH)) },
	{ n: "02", name: "Layered tile", why: "The app-icon direction: pages behind, the open note raised in front. Best on iOS, macOS and the store listing. It needs a flat fallback below 24px (see merges).", light: (s) => layered(s, "a" + s), dark: (s) => layered(s, "b" + s) },
	{ n: "03", name: "Glass N", why: "Stacked translucent sheets, no container. The only mark that is its own shape, so it works bare on a web page or splash. On dark the three tones lighten so the overlaps still read.", light: (s) => tile(s, "#fff", glass(Math.round(s * 0.7))), dark: (s) => tile(s, INK, glass(Math.round(s * 0.7), ["#F6B6CB", "#E985A5", "#C9506F"])) },
	{ n: "05", name: "n and caret", why: "The notes-specific one: you are about to type. The caret is the single accent and can blink on splash and in the empty state. Lowercase reads friendlier but is the least N-like.", light: (s) => tile(s, "#fff", caretN(Math.round(s * 0.7))), dark: (s) => tile(s, INK, caretN(Math.round(s * 0.7), "#fff", "#EE86A5")) },
];
const W = 1706, CW = 790, CH = 540;
const lock = (d: Dir, dark: boolean, label: string) => `<div style="position:relative;height:104px;border-radius:18px;corner-shape:squircle;box-sizing:border-box;padding:0 24px;display:flex;align-items:center;gap:18px;background:${dark ? INK : "#FFFDF8"};${dark ? "" : "box-shadow:0 0 0 1px #E3DCCB inset;"}">${d.light(64).replace(/<span/, "<span").length ? (dark ? d.dark(64) : d.light(64)) : ""}${word(44, dark ? "#fff" : INK)}<span style="position:absolute;right:14px;top:10px;font-size:11px;font-weight:600;color:${dark ? "#A8A194" : MUTED}">${label}</span></div>`;
const card = (d: Dir, i: number) => {
	const x = 45 + (i % 2) * (CW + 36), y = 270 + Math.floor(i / 2) * (CH + 28);
	return `<div style="position:absolute;left:${x}px;top:${y}px;width:${CW}px;height:${CH}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;padding:22px 26px">
<div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">${d.n}</div><div style="${SERIF};font-size:30px;line-height:36px;font-weight:500;letter-spacing:-.4px;margin-top:2px">${d.name}</div>
<div style="position:absolute;left:26px;top:96px">${d.light(250)}</div>
<div style="position:absolute;left:312px;top:96px;width:474px;display:flex;flex-direction:column;gap:14px">${lock(d, false, "LIGHT")}${lock(d, true, "DARK")}<div style="display:flex;align-items:flex-end;gap:18px;margin-top:2px">${[64, 40, 24].map((s) => d.light(s)).join("")}<span style="width:1px;height:48px;background:#E3DCCB;margin:0 4px"></span>${[64, 40, 24].map((s) => d.dark(s)).join("")}</div></div>
<p style="position:absolute;left:26px;top:430px;width:740px;margin:0;font-size:15.5px;line-height:23px;color:#4A453C">${d.why}</p></div>`;
};
type Mg = { n: string; name: string; why: string; hero: (s: number) => string };
const merges: Mg[] = [
	{ n: "A", name: "01 letterform on 02's tile", why: "The heavy arch N replaces the squared N. Keeps the chunky character of 01 and the depth of 02.", hero: (s) => layeredWith(s, "ma" + s, archPath("#fff")) },
	{ n: "B", name: "03 glass N over the layers", why: "No front tile. Three translucent white sheets float over the bands, so the layers show through the letter.", hero: (s) => layeredWith(s, "mb" + s, `<g stroke-linejoin="round" stroke-width="6"><path opacity=".85" d="M25 77 V23 H40 V77 Z" fill="#fff" stroke="#fff"/><path opacity=".6" d="M28 23 H42 L73 77 H59 Z" fill="#fff" stroke="#fff"/><path opacity=".9" d="M60 77 V23 H75 V77 Z" fill="#fff" stroke="#fff"/></g>`, false) 
 },
	{ n: "C", name: "05 caret on 02's tile", why: "Lowercase n in white with a light-pink caret on the raised tile. The caret blinks in motion.", hero: (s) => layeredWith(s, "mc" + s, caretPath("#fff", "#FFD1DF")) },
];
const mcard = (m: Mg, i: number) => {
	const x = 45 + i * (520 + 33), y = 1460;
	return `<div style="position:absolute;left:${x}px;top:${y}px;width:520px;height:480px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;padding:22px 26px">
<div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">MERGE ${m.n}</div><div style="${SERIF};font-size:26px;line-height:32px;font-weight:500;letter-spacing:-.3px;margin-top:2px">${m.name}</div>
<div style="display:flex;justify-content:center;margin-top:18px">${m.hero(220)}</div>
<div style="display:flex;align-items:flex-end;gap:16px;margin-top:18px">${[72, 48, 32, 20].map((s) => m.hero(s)).join("")}</div>
<p style="margin:14px 0 0;font-size:15px;line-height:22px;color:#4A453C">${m.why}</p></div>`;
};
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · ROUND TWO</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">01, 02, 03 and 05, tightened</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1250px">Each one with the Notables wordmark on light and dark, and as app icon from 64 down to 24px. Below are three merges, because 02 is the best app icon but loses its layers when small, and 01, 03 and 05 are the shapes that could ride on it.</p></div>
${dirs.map(card).join("\n")}
<div style="position:absolute;left:45px;top:1410px;${SERIF};font-size:30px;font-weight:500;letter-spacing:-.4px">Merges</div>
${merges.map(mcard).join("\n")}
<div style="position:absolute;left:45px;top:1970px;font-size:15px;line-height:22px;color:${MUTED};max-width:1600px">Tell me the winner (or a pairing, e.g. 02 for app icons and 01 for favicon and tab) and I will lock geometry, build the full set (icon sizes, favicon, wordmark, one-colour) and swap it into the site, app and locked screens.</div>`;
const H = 2030;
writeFileSync(OUT + "BrandZero2.dc.html", `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Brand · Round two</title></head>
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
