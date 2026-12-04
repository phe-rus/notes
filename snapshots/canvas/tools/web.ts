import { readFileSync, writeFileSync } from "node:fs";

const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
let s = readFileSync(`${dir}/Main.dc.html`, "utf8");

const must = (cond: boolean, msg: string) => {
	if (!cond) throw new Error(msg);
};

// 1. title
s = s.replace("<title>Desktop app · note editor</title>", "<title>Web desktop · note editor</title>");

// 2. app area: 816 tall (900 minus browser chrome), square, no window shadow
const rootStart = s.indexOf('<div style="width: 1440px; height: 900px;');
must(rootStart > 0, "root not found");
const rootTagEnd = s.indexOf(">", rootStart);
let rootTag = s.slice(rootStart, rootTagEnd + 1);
rootTag = rootTag
	.replace("height: 900px", "height: 816px")
	.replace(/border-radius: 26px; corner-shape: squircle; box-shadow: [^;]*;/, "");
must(!rootTag.includes("26px"), "root radius still present");
s = s.slice(0, rootStart) + rootTag + s.slice(rootTagEnd + 1);

// 3. the browser owns window controls and back/forward
const g0 = s.indexOf('<div role="group" aria-label="Window controls"');
const g1 = s.indexOf('<button aria-label="Hide library"');
must(g0 > 0 && g1 > g0, "window controls not found");
s = s.slice(0, g0) + s.slice(g1);
s = s.replace(/<button aria-label="Back"[^\n]*\n/, "").replace(/<button aria-label="Forward"[^\n]*\n/, "");

// 4. web-only: where the notes live
const profile = '<div style="display: flex; align-items: center; gap: 10px; padding: 8px 8px 0">';
must(s.includes(profile), "profile row not found");
const storage = `<div style="margin-bottom: 8px; height: 48px; display: flex; align-items: center; gap: 10px; padding: 0 8px 0 12px; border-radius: 14px; background: #EFEBE2">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B6458" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
<span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 13px; line-height: 17px; font-weight: 500">Stored in this browser</span><span style="font-size: 12px; line-height: 16px; color: #6B6458">No folder connected</span></span>
<button style="height: 28px; padding: 0 12px; border: 0; border-radius: 14px; background: #FBEFF0; color: #9E3B4F; font-family: inherit; font-size: 13px; font-weight: 600">Connect</button>
</div>

`;
s = s.replace(profile, storage + profile);

// 5. browser chrome around the app
const ic = (d: string, w = 16, sw = 1.8) =>
	`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const btn = (label: string, d: string, dim = false) =>
	`<button aria-label="${label}" style="width: 32px; height: 32px; border: 0; border-radius: 16px; background: transparent; color: #6B6458;${dim ? " opacity: 0.45;" : ""} display: grid; place-items: center">${ic(d, 18)}</button>`;
const dot = (label: string, c: string) =>
	`<button aria-label="${label}" style="width: 12px; height: 12px; padding: 0; border: 0.5px solid rgba(0, 0, 0, 0.12); border-radius: 6px; background: ${c}"></button>`;

const chrome = `<!-- Browser window -->
<div style="width: 1440px; height: 900px; box-sizing: border-box; position: relative; isolation: isolate; contain: paint; overflow: hidden; border-radius: 12px; background: #F3EFE6; display: flex; flex-direction: column; color: #1C1C1E; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 20px; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.2)">

<!-- Tab strip -->
<div style="height: 40px; flex-shrink: 0; display: flex; align-items: flex-end; gap: 8px; padding: 0 12px; background: #E3DCCB">
<div role="group" aria-label="Window controls" style="height: 40px; display: flex; align-items: center; gap: 8px; padding-right: 10px">${dot("Close", "#FF5F57")}${dot("Minimize", "#FEBC2E")}${dot("Maximize", "#28C840")}</div>
<div role="tab" aria-selected="true" style="width: 232px; height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 12px; border-radius: 10px 10px 0 0; background: #F3EFE6; font-size: 13px">
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#D16988" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="M7 3h7l4 4v14H7z M14 3v4h4"/></svg>
<span style="flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">The caravan left before the heat</span>
<span style="width: 20px; height: 20px; display: grid; place-items: center; color: #6B6458">${ic("M6 6l12 12M18 6 6 18", 12, 2)}</span>
</div>
<button aria-label="New tab" style="width: 28px; height: 28px; margin-bottom: 2px; border: 0; border-radius: 14px; background: transparent; color: #6B6458; display: grid; place-items: center">${ic("M12 5v14M5 12h14", 14, 2)}</button>
</div>

<!-- Toolbar -->
<div style="height: 44px; flex-shrink: 0; display: flex; align-items: center; gap: 4px; padding: 0 12px; background: #F3EFE6">
${btn("Back", "M11 18S5 13.58 5 12s6-6 6-6M5.5 12H19")}${btn("Forward", "M13 18s6-4.42 6-6-6-6-6-6M18.5 12H5", true)}${btn("Reload", "M20.0092 2V5.13219C20.0092 5.42605 19.6418 5.55908 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12")}
<div style="flex: 1; max-width: 640px; height: 30px; margin: 0 auto; display: flex; align-items: center; gap: 8px; padding: 0 14px; border-radius: 15px; background: #EFEBE2; font-size: 13px; color: #6B6458">
<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10h10a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM8 10V7a4 4 0 0 1 8 0v3"/></svg>
<span><span style="color: #1C1C1E">notables.app</span>/salt-road/chapter-3</span>
</div>
<span style="width: 28px; height: 28px; border-radius: 14px; background: #FBEFF0; color: #9E3B4F; display: grid; place-items: center; font-size: 13px; font-weight: 600" aria-hidden="true">L</span>
</div>

`;
s = s.slice(0, s.indexOf(rootTag.slice(0, 40))) + chrome + s.slice(s.indexOf(rootTag.slice(0, 40)));
const end = s.indexOf("</x-dc>");
must(end > 0, "</x-dc> not found");
s = s.slice(0, end) + "</div>\n" + s.slice(end);

writeFileSync(`${dir}/Web.dc.html`, s);

// 6. register the board
const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
cfg.boards["Web.dc.html"] = { x: 0, y: 1100, w: 1440, h: 900, title: "Large · Web desktop · Note editor" };
if (!cfg.order.includes("Web.dc.html")) cfg.order.push("Web.dc.html");
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("ok", s.length);
