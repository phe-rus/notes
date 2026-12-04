// Brand from zero: six directions drawn from two references
//   ref A: flat chunky custom N (arch + diagonal + slanted stem) on a tinted squircle
//   ref B: layered translucent bands with a raised front tile holding the letter
// Writes project/BrandZero.dc.html. Marks are original SVG; exported so later boards can reuse them.
import { writeFileSync } from "node:fs";
const OUT = new URL("../project/", import.meta.url).pathname;
const INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458", ROSE = "#9E3B4F", PINK = "#D16988", BLUSH = "#F6DDE6";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";

const svg = (s: number, vb: string, inner: string) => `<svg width="${s}" height="${s}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0">${inner}</svg>`;

// 1. Arch N: one heavy flat shape, arch left, slanted stem right (ref A, redrawn)
export const archN = (s: number, fill = INK) =>
	svg(s, "0 0 100 100", `<path fill="${fill}" transform="translate(10 14.5) scale(.36) translate(-494 -570)" d="M494 768 V650 C494 598 522 570 568 570 C612 570 630 596 642 636 L652 672 L653 575 H715 L695 768 H625 L575 628 C572 622 568 620 565 620 C557 620 553 628 553 645 V768 Z"/>`);

// 2. Layered: bands + raised front tile (ref B, in the brand pinks)
export const layered = (s: number, id: string) =>
	svg(s, "0 0 200 200", `<defs>
<clipPath id="${id}c"><rect width="200" height="200" rx="46"/></clipPath>
<linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8688C"/><stop offset="1" stop-color="#B53A60"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="${id}s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="9" stdDeviation="8" flood-color="#5A1328" flood-opacity=".38"/></filter>
</defs>
<g clip-path="url(#${id}c)"><rect width="200" height="200" fill="#F3A9BF"/><rect y="42" width="200" height="50" fill="#E88DA9"/><rect y="92" width="200" height="50" fill="#D16988"/><rect y="142" width="200" height="58" fill="#A94560"/><rect width="200" height="56" fill="url(#${id}h)"/></g>
<g filter="url(#${id}s)"><rect x="12" y="43" width="112" height="114" rx="26" fill="url(#${id}t)"/></g>
<rect x="12.6" y="43.6" width="110.8" height="112.8" rx="25.4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
<path fill="#fff" d="M38 128 V76 H54 L70 106 V76 H86 V128 H70 L54 98 V128 Z" stroke="#fff" stroke-width="4" stroke-linejoin="round" transform="translate(5 0)"/>`);

// 3. Glass N: three translucent strokes (stem, diagonal, stem) that darken where they cross
export const glassN = (s: number) =>
	svg(s, "0 0 100 100", `<g stroke-linejoin="round" stroke-width="6">
<path opacity=".82" d="M25 77 V23 H40 V77 Z" fill="#F08FAE" stroke="#F08FAE"/>
<path opacity=".8" d="M28 23 H42 L73 77 H59 Z" fill="${PINK}" stroke="${PINK}"/>
<path opacity=".85" d="M60 77 V23 H75 V77 Z" fill="${ROSE}" stroke="${ROSE}"/></g>`);

// 4. Folded N: geometric N whose top-right corner is a turned page
export const foldedN = (s: number, fill = ROSE, fold = "#F1B3C6") =>
	svg(s, "0 0 100 100", `<g stroke-linejoin="round" stroke-width="5"><path fill="${fill}" stroke="${fill}" d="M23 79 V21 H41 L59 55 V21 H66 L78 33 V79 H60 L41 45 V79 Z"/><path fill="${fold}" stroke="${fold}" d="M66 21 V33 H78 Z"/></g>`);

// 5. n and a caret: lowercase arch plus a text cursor
export const caretN = (s: number, ink = INK, caret = PINK) =>
	svg(s, "0 0 100 100", `<g transform="translate(-5 0)"><path d="M30 76 V52 C30 38 38 31 50 31 C62 31 68 38 68 52 V76" fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><rect x="82" y="26" width="9" height="52" rx="4.5" fill="${caret}"/></g>`);

// 6. One pen stroke: N drawn without lifting, ending in a nib dot
export const penN = (s: number, ink = ROSE, dot = INK) =>
	svg(s, "0 0 100 100", `<path d="M27 76 V26 L73 74" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="74" cy="27" r="7.5" fill="${dot}"/>`);

const tile = (s: number, bg: string, inner: string, r = 0.225) => `<span style="width:${s}px;height:${s}px;flex-shrink:0;display:grid;place-items:center;background:${bg};border-radius:${Math.round(s * r)}px;corner-shape:squircle;box-shadow:0 0 0 1px rgba(40,30,0,.07) inset">${inner}</span>`;

type Dir = { n: string; name: string; why: string; hero: string; small: (s: number) => string; note: string };
const dirs: Dir[] = [
	{ n: "01", name: "Arch N", why: "Reference A, redrawn. One heavy flat shape: the arch is a page edge curling over, the diagonal is the stroke of the pen. Reads at 16px, no gradients, prints in one colour.", hero: tile(230, BLUSH, archN(150)), small: (s) => tile(s, BLUSH, archN(Math.round(s * 0.66))), note: "Flat · tinted tile" },
	{ n: "02", name: "Layered tile", why: "Reference B, in our pinks. Bands behind are pages of a stack, the raised tile in front is the note you have open. The only direction with real depth, so it is the iOS and macOS one.", hero: layered(230, "z2"), small: (s) => layered(s, "z2s" + s), note: "Depth · needs 3D at 48px+" },
	{ n: "03", name: "Glass N", why: "Three translucent strokes, stem, diagonal, stem. Where they overlap the colour deepens, so the N is built from stacked sheets and still needs no container. Pink to rose reads as paper edges.", hero: tile(230, "#fff", glassN(160)), small: (s) => tile(s, "#fff", glassN(Math.round(s * 0.7))), note: "Translucent · 3 tones" },
	{ n: "04", name: "Folded N", why: "A plain geometric N with the top-right corner turned down like a dog-eared page. The fold is the whole idea and it survives one-colour use by dropping to an outline.", hero: tile(230, "#FBEFF1", foldedN(160)), small: (s) => tile(s, "#FBEFF1", foldedN(Math.round(s * 0.7))), note: "Flat · 2 tones" },
	{ n: "05", name: "n and caret", why: "A lowercase arch with a text cursor beside it. The most literal 'notes' mark: you are about to type. The caret is the one accent colour and can blink in the splash screen.", hero: tile(230, "#fff", caretN(160)), small: (s) => tile(s, "#fff", caretN(Math.round(s * 0.7))), note: "Flat · caret accent" },
	{ n: "06", name: "One pen stroke", why: "An N drawn without lifting the pen, ending in a nib dot. Warmest and most handwritten of the six, but thinner, so it is the weakest at favicon size.", hero: tile(230, "#FBF4E8", penN(160)), small: (s) => tile(s, "#FBF4E8", penN(Math.round(s * 0.7))), note: "Line · 1 stroke" },
];

const W = 1706, CW = 520, CH = 570, GX = 36;
const card = (d: Dir, i: number) => {
	const x = 45 + (i % 3) * (CW + GX), y = 270 + Math.floor(i / 3) * (CH + 30);
	return `<div style="position:absolute;left:${x}px;top:${y}px;width:${CW}px;height:${CH}px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;padding:22px 26px">
<div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">${d.n} · ${d.note.toUpperCase()}</span></div>
<div style="${SERIF};font-size:30px;line-height:36px;font-weight:500;letter-spacing:-.4px;margin-top:4px">${d.name}</div>
<div style="display:flex;justify-content:center;margin-top:18px">${d.hero}</div>
<div style="display:flex;align-items:flex-end;gap:16px;margin-top:20px">${[72, 48, 32, 20].map((s) => d.small(s)).join("")}</div>
<p style="margin:16px 0 0;font-size:15px;line-height:22px;color:#4A453C">${d.why}</p></div>`;
};

const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · STARTING FROM ZERO</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">Six directions from your two references</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1250px">Nothing carried over from the notepad marks. Both references are a single letter on a rounded tile, one flat and chunky, one layered and soft, so the letter is N and the question is how much depth it carries. 01 and 04 are the flat family, 02 is the depth family, 03 sits between, 05 and 06 are the notes-specific ideas.</p></div>
${dirs.map(card).join("\n")}
<div style="position:absolute;left:45px;top:1488px;font-size:15px;line-height:22px;color:${MUTED};max-width:1600px">Next step: pick one or two (or say which parts to merge, e.g. the 01 letterform with 02's layered tile) and I will tighten the geometry, set colour and wordmark, and test it as app icon, favicon, tab and on ink.</div>`;

const page = (w: number, h: number, title: string, b: string) => `<!doctype html>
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
${b}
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
if (import.meta.main) {
	writeFileSync(OUT + "BrandZero.dc.html", page(W, 1540, "Brand · From zero", body));
	console.log("ok");
}
