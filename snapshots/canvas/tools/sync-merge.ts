// Phone boards for the sealed-remote merge: PhoneSyncMerged (silent auto-merge) and PhoneSyncConflict (same block edited on two devices).
// Derives chrome from PhoneDetails.dc.html, registers both in canvas.json on the "Details & history" row.
import { readFileSync, writeFileSync } from "node:fs";

const DIR = "/home/laniina/projects/notes/snapshots/canvas/project";
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};
const src = readFileSync(`${DIR}/PhoneDetails.dc.html`, "utf8");

const svg = (d: string, w = 16, sw = 1.8) =>
	`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="${d}"/></svg>`;
const CLOUD_OK = "M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 0 9.5zM9.5 13l2 2 3.5-4";
const TABLET = "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2";
const PHONE = "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2";
const UNDO = "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12";

const SERIF = "'Newsreader', 'New York', 'Iowan Old Style', Georgia, serif";
const BLUE = "#4B7BB5";
const BLUE_BG = "#E8EEF6";
const AMBER = "#9A5B00";
const AMBER_BG = "#FDF1DC";

// header from the Details board, with the draft pill swapped for a sync pill
const a = src.indexOf('<div style="width: 393px; height: 852px');
const hdrEnd = src.indexOf('<div style="padding: 4px 22px 0">');
must(a > 0 && hdrEnd > a, "header not found");
let head = src.slice(a, hdrEnd);
const pillRe = /<span style="height: 36px; display: flex; align-items: center; gap: 6px; padding: 0 14px; border-radius: 999px; background: rgba\(253, 252, 249, 0\.92\); box-shadow: 0 0 0 0\.5px rgba\(40, 30, 0, 0\.14\); font-size: 15px">.*?Draft 4<\/span>/s;
must(pillRe.test(head), "pill not found");
const pill = (label: string, tint?: [string, string]) =>
	`<span style="height: 36px; display: flex; align-items: center; gap: 6px; padding: 0 14px; border-radius: 999px; background: ${tint ? tint[0] : "rgba(253, 252, 249, 0.92)"}; ${tint ? `color: ${tint[1]}; ` : ""}box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.14); font-size: 15px">${svg(CLOUD_OK)}${label}</span>`;
const withPill = (label: string, tint?: [string, string]) => head.replace(pillRe, pill(label, tint));

const chip = (icon: string, text: string, bg: string, fg: string) =>
	`<span style="height: 22px; flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px; padding: 0 9px 0 7px; border-radius: 999px; background: ${bg}; color: ${fg}; font-size: 12px; font-weight: 600">${svg(icon, 12, 2)}${text}</span>`;

const kicker = `<div style="font-size: 13px; line-height: 18px; color: #6B6458">The Salt Road · Chapter 3</div><div style="margin: 6px 0 14px; font-family: ${SERIF}; font-size: 30px; line-height: 36px; font-weight: 500; letter-spacing: -0.3px">The caravan left before the heat</div>`;
const para = (t: string, extra = "") =>
	`<p style="margin: 0 0 14px; font-family: ${SERIF}; font-size: 19px; line-height: 30px; color: #24221F; ${extra}">${t}</p>`;
const p1 = para("The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time, because counting was the only part of the journey she could control.");

const shell = (title: string, body: string, pillHtml: string, overlay: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500&display=swap" rel="stylesheet">
<style>
body{margin:0}
</style>
</helmet>
${pillHtml}
<div style="padding: 4px 22px 0">${kicker}${body}</div>
${overlay}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":393,"height":852}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;

// ---------- board 1: silent auto-merge ----------
const merged = para(
	"By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about. Hamid said nothing, which was how Imara knew he agreed.",
	`margin-left: -12px; padding-left: 10px; border-left: 3px solid ${BLUE}; margin-bottom: 8px`,
);
const mergedMarker = `<div style="margin: 0 0 18px -12px; padding-left: 10px; display: flex; align-items: center; gap: 6px; font-size: 12px; line-height: 18px; color: ${BLUE}">${svg(TABLET, 13, 1.8)}Merged from iPad · 10:09</div>`;
const p3 = para("The camels slowed at the first dune. Nobody told them to.");
const toast = `<div style="position: absolute; left: 12px; right: 12px; bottom: 28px; z-index: 9; box-sizing: border-box; height: 56px; padding: 0 8px 0 16px; display: flex; align-items: center; gap: 10px; border-radius: 28px; corner-shape: squircle; background: rgba(253, 252, 249, 0.96); box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.16), 0 12px 36px rgba(40, 30, 0, 0.18)"><span style="width: 28px; height: 28px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; background: ${BLUE_BG}; color: ${BLUE}">${svg(TABLET, 16)}</span><span style="flex: 1; min-width: 0; font-size: 15px; line-height: 20px"><span style="font-weight: 600">Merged from iPad</span><span style="color: #6B6458"> · 1 paragraph</span></span><button style="height: 40px; padding: 0 14px; border: 0; border-radius: 999px; display: inline-flex; align-items: center; gap: 6px; background: rgba(239, 235, 226, 0.9); color: #1C1C1E; font-size: 15px; font-weight: 500">${svg(UNDO, 16)}Undo</button></div>`;
writeFileSync(
	`${DIR}/PhoneSyncMerged.dc.html`,
	shell("Compact · Phone · Sync · Auto-merged", p1 + merged + mergedMarker + p3, withPill("Synced", [BLUE_BG, BLUE]), toast),
);

// ---------- board 2: same block edited on two devices ----------
const mine = para(
	"By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about.",
	`margin-left: -12px; padding-left: 10px; border-left: 3px solid ${AMBER}; margin-bottom: 10px`,
);
const btn = (label: string, primary: boolean) =>
	`<button style="flex: ${primary ? "1.2" : "1"}; height: 40px; padding: 0 12px; border: 0; border-radius: 999px; font-size: 15px; font-weight: ${primary ? 600 : 500}; background: ${primary ? "#FBEFF0" : "rgba(253, 252, 249, 0.92)"}; color: ${primary ? "#9E3B4F" : "#1C1C1E"}; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.14); white-space: nowrap">${label}</button>`;
const other = `<div style="margin: 0 0 16px; box-sizing: border-box; padding: 12px 14px 12px; border-radius: 22px; corner-shape: squircle; background: ${AMBER_BG}; box-shadow: 0 0 0 0.5px rgba(154, 91, 0, 0.28)"><div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px">${chip(TABLET, "Other version · iPad", "#FFFFFF", AMBER)}<span style="flex: 1"></span><span style="font-size: 12px; color: #6B6458; font-variant-numeric: tabular-nums">10:09</span></div><p style="margin: 0 0 12px; font-family: ${SERIF}; font-size: 17px; line-height: 26px; color: #24221F">By noon the road had become a rumour. Ahead lay the well at Teru; behind them, <span style="background: rgba(154, 91, 0, 0.16); border-radius: 3px">everything left unsaid</span>.</p><div style="display: flex; gap: 8px">${btn("Keep mine", false)}${btn("Use iPad’s", false)}${btn("Keep both", true)}</div></div>`;
const hint = `<div style="margin: 4px 0 0; display: flex; align-items: flex-start; gap: 8px; font-size: 13px; line-height: 18px; color: #6B6458">${svg("M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z", 15)}<span>You and iPad both changed this paragraph. Nothing was lost; the other version is kept until you choose.</span></div>`;
const p3b = para("The camels slowed at the first dune. Nobody told them to.", "margin-top: 18px");
writeFileSync(
	`${DIR}/PhoneSyncConflict.dc.html`,
	shell(
		"Compact · Phone · Sync · Same paragraph on two devices",
		p1 + mine + other + hint + p3b,
		withPill("1 to review", [AMBER_BG, AMBER]),
		"",
	),
);

// ---------- register on the Details & history row ----------
const p = `${DIR}/canvas.json`;
const j = JSON.parse(readFileSync(p, "utf8"));
const add: [string, string, number][] = [
	["PhoneSyncMerged", "Compact · Phone · Sync · Auto-merged", 1479],
	["PhoneSyncConflict", "Compact · Phone · Sync · Same paragraph on two devices", 1972],
];
for (const [n, title, x] of add) {
	j.boards[`${n}.dc.html`] = { h: 852, title, w: 393, x, y: 4368 };
	if (Array.isArray(j.order) && !j.order.includes(`${n}.dc.html`)) {
		const i = j.order.indexOf("PhoneDetailsPublishing.dc.html");
		j.order.splice(i + 1, 0, `${n}.dc.html`);
	}
}
writeFileSync(p, JSON.stringify(j, null, 2));
console.log("ok");
