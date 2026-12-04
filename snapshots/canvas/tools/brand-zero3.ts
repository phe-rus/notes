// Round three: Merge B (glass N over the layers) refined, plus three candidates for "what's missing".
import { writeFileSync } from "node:fs";
const OUT = new URL("../project/", import.meta.url).pathname;
const INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458", ROSE = "#9E3B4F";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const GEO = "font-family:'Google Sans','Product Sans','Plus Jakarta Sans','Outfit','Nunito Sans',-apple-system,BlinkMacSystemFont,'SF Pro Rounded','Segoe UI',sans-serif";
type O = { fold?: boolean; rules?: boolean; tone?: boolean };
const glassOnLayers = (s: number, id: string, o: O = {}) => {
	const R = o.fold ? "M126 48 H137 L148 59 V152 H126 Z" : "M126 48 H148 V152 H126 Z";
	const rt = o.tone ? `<path d="${R}" fill="#8F2F4B" stroke="#8F2F4B" opacity=".6"/>` : `<path d="${R}" fill="#fff" stroke="#fff" opacity=".52"/>`;
	return `<svg width="${s}" height="${s}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0"><defs>
<clipPath id="${id}c"><rect width="200" height="200" rx="46"/></clipPath>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}e" gradientUnits="userSpaceOnUse" x1="0" y1="44" x2="0" y2="156"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".6" stop-color="#fff" stop-opacity=".15"/></linearGradient>
<filter id="${id}s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="7" stdDeviation="6" flood-color="#5A1328" flood-opacity=".4"/></filter></defs>
<g clip-path="url(#${id}c)"><rect width="200" height="200" fill="#F3A9BF"/><rect y="42" width="200" height="50" fill="#E88DA9"/><rect y="92" width="200" height="50" fill="#D16988"/><rect y="142" width="200" height="58" fill="#A94560"/><rect width="200" height="56" fill="url(#${id}h)"/>${o.rules ? [30, 66, 116, 166].map((y) => `<rect y="${y}" width="200" height="1.6" fill="#fff" opacity=".28"/>`).join("") : ""}</g>
<g filter="url(#${id}s)" stroke-width="8" stroke-linejoin="round"><path d="M52 48 H74 V152 H52 Z" fill="#fff" stroke="#fff" opacity=".52"/><path d="M52 48 H76 L148 152 H124 Z" fill="#fff" stroke="#fff" opacity=".4"/>${rt}</g>
<g stroke-width="8" stroke-linejoin="round" fill="none" stroke="url(#${id}e)" opacity=".7"><path d="M52 48 H74 V152 H52 Z"/><path d="M52 48 H76 L148 152 H124 Z"/><path d="${R}"/></g>
${o.fold ? `<path d="M137 48 V59 H148 Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round" opacity=".95"/>` : ""}</svg>`;
};
const word = (s: number, c = INK) => `<span style="${GEO};font-weight:500;letter-spacing:-.02em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const lock = (dark: boolean) => `<div style="height:110px;border-radius:18px;corner-shape:squircle;box-sizing:border-box;padding:0 26px;display:flex;align-items:center;gap:20px;background:${dark ? INK : "#FFFDF8"};${dark ? "" : "box-shadow:0 0 0 1px #E3DCCB inset;"}">${glassOnLayers(70, dark ? "ld" : "ll")}${word(48, dark ? "#fff" : INK)}</div>`;
const W = 1706;
const hero = `<div style="position:absolute;left:45px;top:260px;width:640px;height:640px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;display:grid;place-items:center"><span style="position:absolute;left:26px;top:22px;font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">MERGE B, REFINED</span>${glassOnLayers(430, "hero")}</div>
<div style="position:absolute;left:709px;top:260px;width:952px;height:640px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;padding:22px 26px">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:22px">${lock(false)}${lock(true)}</div>
<div style="display:flex;align-items:flex-end;gap:22px;margin-top:22px">${[112, 80, 56, 40, 28, 20].map((s, i) => glassOnLayers(s, "sz" + i)).join("")}</div>
<div style="${SERIF};font-size:24px;line-height:30px;font-weight:500;margin-top:26px">What changed from round two</div>
<ul style="margin:10px 0 0;padding-left:20px;font-size:16px;line-height:25px;color:#4A453C">
<li><b>Real glass, not paper.</b> The three sheets now cast a soft shadow onto the bands and carry a bright top edge that fades down.</li>
<li><b>Overlaps brighten.</b> Where a sheet crosses another the glass gets denser, so the N is visibly made of stacked sheets.</li>
<li><b>Bigger and heavier.</b> The N fills more of the tile with thicker stems, so it still reads at 24px.</li>
<li><b>Rounded corners</b> on every sheet, matching the squircle of the tile.</li></ul></div>`;
const variants: { n: string; name: string; why: string; o: O }[] = [
	{ n: "1", name: "Folded page", why: "The right sheet gets a turned corner. Says 'page' immediately, and ties back to 04.", o: { fold: true } },
	{ n: "2", name: "Ruled notebook", why: "Faint ruling lines run behind the glass, so the layers read as lined paper and the N looks laid on a notebook.", o: { rules: true } },
	{ n: "3", name: "Colour in the glass", why: "The right sheet picks up a deep rose, so there is one dark anchor and the N has a clear weight on the right. Closest to the original 03.", o: { tone: true } },
];
const vc = variants.map((v, i) => `<div style="position:absolute;left:${45 + i * 553}px;top:930px;width:520px;height:500px;box-sizing:border-box;border-radius:24px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 1px #E3DCCB inset;padding:22px 26px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">ADD ${v.n}</div><div style="${SERIF};font-size:26px;line-height:32px;font-weight:500;margin-top:2px">${v.name}</div><div style="display:flex;justify-content:center;margin-top:16px">${glassOnLayers(220, "v" + i, v.o)}</div><div style="display:flex;align-items:flex-end;gap:16px;margin-top:16px">${[64, 40, 24, 20].map((s, j) => glassOnLayers(s, `v${i}s${j}`, v.o)).join("")}</div><p style="margin:12px 0 0;font-size:15px;line-height:22px;color:#4A453C">${v.why}</p></div>`).join("");
const H = 1520;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · ROUND THREE</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">Glass N over the layers</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1300px">Merge B refined, with no front tile. You said something is missing. My guess is it lacks a clue that this is a notes app, since a glass N on pink bands could be any app. Below the main mark are three single additions, one each, so you can say which fills the gap or tell me what you had in mind.</p></div>
${hero}
${vc}
<div style="position:absolute;left:45px;top:1460px;font-size:15px;line-height:22px;color:${MUTED}">Each addition is independent. We can combine them (for example 1 and 3) or drop all three.</div>`;
writeFileSync(OUT + "BrandZero3.dc.html", `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Brand · Round three</title></head>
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
