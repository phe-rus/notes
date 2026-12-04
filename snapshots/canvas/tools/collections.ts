import { readFileSync, writeFileSync } from "node:fs";

const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
const must = (c: boolean, m: string) => {
	if (!c) throw new Error(m);
};

// ============ 1. Tags in the sidebar (Main) ============
let main = readFileSync(`${dir}/Main.dc.html`, "utf8");
if (!main.includes('aria-label="Tags"')) {
	const marker = '<div style="margin-top: 12px; height: 28px; display: flex; align-items: center; gap: 8px; padding: 0 8px; border-radius: 8px; color: #D70015">';
	must(main.includes(marker), "recently deleted row not found");
	const tagsHtml = `<div style="margin-top: 20px; padding: 0 8px 6px; font-size: 13px; line-height: 18px; font-weight: 500; color: #6B6458">Tags</div>
<div aria-label="Tags" style="display: flex; flex-wrap: wrap; gap: 6px; padding: 0 4px">
<sc-for list="{{tags}}" as="t" hint-placeholder-count="4">
<span style="height: 26px; display: flex; align-items: center; padding: 0 11px; border-radius: 13px; background: {{t.bg}}; color: {{t.fg}}; font-size: 13px">{{t.label}}</span>
</sc-for>
</div>

`;
	main = main.replace(marker, tagsHtml + marker);
	const dataAt = "const recents = [";
	must(main.includes(dataAt), "recents data not found");
	main = main.replace(
		dataAt,
		`const tags = [
{ label: 'All Tags', bg: '#E7E1D3', fg: '#1C1C1E' },
{ label: '#book', bg: '#EFEBE2', fg: '#6B6458' },
{ label: '#ideas', bg: '#EFEBE2', fg: '#6B6458' },
{ label: '#draft', bg: '#EFEBE2', fg: '#6B6458' }
];
${dataAt}`,
	);
	must(main.includes("return { actions, recents,"), "return not found");
	main = main.replace("return { actions, recents,", "return { actions, recents, tags,");
	writeFileSync(`${dir}/Main.dc.html`, main);
}

// ============ 2. shared pieces for the two folder-view boards ============
const base = readFileSync(`${dir}/Main.dc.html`, "utf8");

// plain state + Fiction selected (instead of the chapter)
let plain = base;
const m0 = plain.indexOf("<!-- Row menu");
const mend = plain.indexOf("</div>\n</x-dc>");
must(m0 > 0 && mend > m0, "row menu not found");
plain = plain.slice(0, m0) + plain.slice(mend);

const sel = "{ open: true, folder: true, hover: true }";
must(plain.includes(sel), "fiction row not found");
plain = plain.replace(sel, "{ open: true, folder: true, active: true }");
const chap = plain.match(/row\(2, 'The caravan left before the heat'[^\n]*active: true[^\n]*/);
must(!!chap, "chapter row not found");
plain = plain.replace(chap![0], chap![0].replace(", active: true", ""));

const noteData = `const today = [
{ title: 'The caravan left before the heat', time: '2:14 PM', where: 'The Salt Road', dot: '#D16988', preview: 'The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time.' },
{ title: 'Reading list', time: '1:20 PM', where: 'Fiction', dot: 'transparent', preview: 'Salt: A World History. The Dunes of Teru. Night Caravans. A short atlas of wells.' }
];
const week = [
{ title: 'The salt merchant', time: 'Tuesday', where: 'The Salt Road', dot: '#248A3D', preview: 'Hamid weighed the salt twice, and still the buyer said the scale was wrong.' },
{ title: 'Leaving the coast', time: 'Monday', where: 'The Salt Road', dot: '#248A3D', preview: 'They left before the tide turned, with the harbour bells still ringing behind them.' },
{ title: 'Chapter plan', time: 'Sunday', where: 'Fiction', dot: 'transparent', preview: '1 The coast. 2 The merchant. 3 The heat. 4 The well at Teru.' }
];
const older = [
{ title: 'Imara, character notes', time: '11/24/26', where: 'Fiction', dot: 'transparent', preview: 'Counts things when afraid. Carries her mother\\'s compass but never uses it.' },
{ title: 'Map of the salt road', time: '11/19/26', where: 'The Salt Road', dot: 'transparent', preview: 'Coast, three wells, the dunes of Teru, and the border nobody mentions.' },
{ title: 'Names and places', time: '11/12/26', where: 'Fiction', dot: 'transparent', preview: 'Teru, Imara, Hamid, the Ash Dunes, the well keeper, the salt court.' },
{ title: 'Opening scene drafts', time: '11/03/26', where: 'Fiction', dot: 'transparent', preview: 'Draft one began at the well. Draft two begins with the counting.' }
];
`;
const withData = (s: string) => {
	must(s.includes("const recents = ["), "data anchor missing");
	s = s.replace("const recents = [", noteData + "const recents = [");
	return s.replace("return { actions, recents, tags,", "return { actions, recents, tags, today, week, older,");
};

const icon = (d: string, w = 18, sw = 1.7) =>
	`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const LIST = "M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01";
const GRID = "M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z";
const PLUS = "M12 5v14M5 12h14";
const SEARCH = "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM20 20l-4-4";

const segmented = (active: "list" | "gallery") => {
	const on = "background: #FFFFFF; color: #1C1C1E; box-shadow: 0 1px 3px rgba(40, 30, 0, 0.14)";
	const off = "background: transparent; color: #6B6458";
	const seg = (label: string, d: string, isOn: boolean) =>
		`<button aria-label="${label}" aria-pressed="${isOn}" style="width: 40px; height: 30px; border: 0; border-radius: 15px; display: grid; place-items: center; ${isOn ? on : off}">${icon(d, 17)}</button>`;
	return `<div role="group" aria-label="View" style="height: 36px; box-sizing: border-box; padding: 3px; display: flex; gap: 2px; border-radius: 18px; background: #EFEBE2">${seg("List", LIST, active === "list")}${seg("Gallery", GRID, active === "gallery")}</div>`;
};
const circle = (label: string, d: string, soft = false) =>
	`<button aria-label="${label}" style="width: 36px; height: 36px; border: 0; border-radius: 18px; background: ${soft ? "#FBEFF0" : "transparent"}; color: ${soft ? "#9E3B4F" : "#6B6458"}; display: grid; place-items: center">${icon(d, 18, 1.9)}</button>`;
const folderIc = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const SERIF = "font-family: 'Newsreader', 'New York', 'Iowan Old Style', Georgia, serif";
const MAIN_OPEN =
	'<main style="position: relative; isolation: isolate; contain: paint; flex: 1; min-width: 0; margin: 12px 12px 12px 0; display: flex; flex-direction: column; overflow: hidden; border-radius: 14px; corner-shape: squircle; border: 1px solid #E3DCCB; background: #FFFDF8">';

const replaceMain = (s: string, replacement: string) => {
	const a = s.indexOf("<main");
	const b = s.indexOf("</main>") + "</main>".length;
	must(a > 0 && b > a, "main not found");
	return s.slice(0, a) + replacement + s.slice(b);
};

// ============ 3. Gallery board ============
const gallerySection = (label: string, list: string) => `<h2 style="margin: 18px 0 14px; font-size: 22px; line-height: 28px; font-weight: 700">${label}</h2>
<div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px 20px">
<sc-for list="{{${list}}}" as="n" hint-placeholder-count="3">
<div style="display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0">
<div style="width: 100%; height: 132px; box-sizing: border-box; padding: 12px 12px 0; overflow: hidden; border-radius: 14px; corner-shape: squircle; border: 1px solid #E3DCCB; background: #FDFCF9; ${SERIF}; font-size: 11px; line-height: 15px; color: #6B6458"><span style="display: block; margin-bottom: 4px; font-weight: 600; color: #24221F">{{n.title}}</span>{{n.preview}}</div>
<span style="max-width: 100%; margin-top: 3px; font-size: 14px; line-height: 18px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.title}}</span>
<span style="font-size: 12px; line-height: 16px; color: #6B6458">{{n.time}}</span>
<span style="max-width: 100%; display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458">${folderIc}<span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.where}}</span><span style="width: 6px; height: 6px; flex-shrink: 0; border-radius: 3px; background: {{n.dot}}"></span></span>
</div>
</sc-for>
</div>`;

const galleryMain = `${MAIN_OPEN}
<div style="flex: 1; min-height: 0; overflow-x: hidden; overflow-y: auto; border-radius: inherit">
<header style="position: sticky; top: 0; z-index: 2; height: 64px; box-sizing: border-box; padding: 0 20px; display: flex; align-items: center; justify-content: space-between; border-radius: 14px 14px 0 0; background: rgba(255, 253, 248, 0.88); backdrop-filter: blur(14px)">
<div style="display: flex; flex-direction: column"><h1 style="margin: 0; font-size: 17px; line-height: 22px; font-weight: 600">Fiction</h1><span style="font-size: 13px; line-height: 17px; color: #6B6458">9 notes</span></div>
<div style="display: flex; align-items: center; gap: 8px">
${segmented("gallery")}
<button style="height: 36px; display: flex; align-items: center; gap: 6px; padding: 0 12px; border: 0; border-radius: 18px; background: #F3EFE6; color: #6B6458; font-family: inherit; font-size: 14px">Date edited<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
${circle("Search", SEARCH)}${circle("New note", PLUS, true)}
</div>
</header>
<div style="padding: 0 24px 40px">
${gallerySection("Today", "today")}
${gallerySection("Previous 7 days", "week")}
${gallerySection("November", "older")}
</div>
</div>
</main>`;
let gallery = withData(replaceMain(plain, galleryMain));
gallery = gallery.replace("<title>Desktop app · note editor</title>", "<title>Desktop app · folder gallery</title>");
writeFileSync(`${dir}/Gallery.dc.html`, gallery);

// ============ 4. List board (list column + editor) ============
const inner0 = plain.indexOf(">", plain.indexOf("<main")) + 1;
const inner1 = plain.indexOf("</main>");
let editor = plain.slice(inner0, inner1);

const p0 = editor.indexOf("<!-- Format panel");
const p1 = editor.indexOf("<!-- Floating writing tools -->");
must(p0 >= 0 && p1 > p0, "format panel not found");
editor = editor.slice(0, p0) + editor.slice(p1);
const a0 = editor.indexOf("<!-- Floating details card");
const a1 = editor.indexOf("</aside>") + "</aside>".length;
must(a0 >= 0 && a1 > a0, "details card not found");
editor = editor.slice(0, a0) + editor.slice(a1);
const aa = '<button aria-label="Format" aria-pressed="true" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: #FBEFF0; color: #9E3B4F;';
must(editor.includes(aa), "Aa not found");
editor = editor.replace(aa, '<button aria-label="Format" style="width: 44px; height: 40px; border: 0; border-radius: 20px; background: transparent; color: inherit;');
editor = editor.replace(' aria-pressed="true"', "").replace("border-radius: 16px; background: #EFEBE2; color: #1C1C1E;", "border-radius: 16px; background: transparent; color: inherit;");

const listRow = (sel: boolean) => `<div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; ${sel ? "background: #FBEFF0" : ""}">
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px">
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; line-height: 20px; font-weight: 600; ${sel ? "color: #9E3B4F" : ""}"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.title}}</span><span style="width: 6px; height: 6px; flex-shrink: 0; border-radius: 3px; background: {{n.dot}}"></span></span>
<span style="display: flex; gap: 8px; font-size: 13px; line-height: 18px; color: #6B6458"><span style="flex-shrink: 0">{{n.time}}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.preview}}</span></span>
<span style="display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458">${folderIc}{{n.where}}</span>
</div>
</div>`;
const listGroup = (label: string, list: string, firstSelected: boolean) => `<h2 style="margin: 14px 12px 6px; font-size: 17px; line-height: 22px; font-weight: 700">${label}</h2>
<sc-for list="{{${list}}}" as="n" hint-placeholder-count="3">
${listRow(false)}
</sc-for>`;

const listCol = `<div style="width: 340px; flex-shrink: 0; display: flex; flex-direction: column; border-right: 1px solid #E3DCCB">
<div style="height: 64px; flex-shrink: 0; box-sizing: border-box; padding: 0 12px 0 16px; display: flex; align-items: center; justify-content: space-between">
<div style="display: flex; flex-direction: column"><span style="font-size: 17px; line-height: 22px; font-weight: 600">Fiction</span><span style="font-size: 13px; line-height: 17px; color: #6B6458">9 notes</span></div>
<div style="display: flex; align-items: center; gap: 4px">${segmented("list")}${circle("New note", PLUS, true)}</div>
</div>
<div style="flex: 1; min-height: 0; overflow-y: auto; padding: 0 8px 24px">
<h2 style="margin: 4px 12px 6px; font-size: 17px; line-height: 22px; font-weight: 700">Today</h2>
<div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #FBEFF0">
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px">
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; line-height: 20px; font-weight: 600; color: #9E3B4F"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">The caravan left before the heat</span><span style="width: 6px; height: 6px; flex-shrink: 0; border-radius: 3px; background: #D16988"></span></span>
<span style="display: flex; gap: 8px; font-size: 13px; line-height: 18px; color: #6B6458"><span style="flex-shrink: 0">2:14 PM</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">The dunes were still the colour of ash</span></span>
<span style="display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458">${folderIc}The Salt Road</span>
</div>
</div>
<sc-for list="{{todayRest}}" as="n" hint-placeholder-count="1">
${listRow(false)}
</sc-for>
${listGroup("Previous 7 days", "week", false)}
${listGroup("November", "older", false)}
</div>
</div>`;

const listMain = `${MAIN_OPEN}
${listCol}
<div style="position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column">
${editor}
</div>
</main>`;
let list = withData(replaceMain(plain, listMain));
list = list.replace("const recents = [", "const todayRest = today.slice(1);\nconst recents = [").replace("return { actions, recents, tags, today, week, older,", "return { actions, recents, tags, today, todayRest, week, older,");
list = list.replace("<title>Desktop app · note editor</title>", "<title>Desktop app · folder list</title>");
writeFileSync(`${dir}/List.dc.html`, list);

// ============ 5. register boards ============
const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
cfg.boards["Gallery.dc.html"] = { x: 0, y: 0, w: 1440, h: 900, title: "Large · Desktop · Folder · Gallery" };
cfg.boards["List.dc.html"] = { x: 0, y: 0, w: 1440, h: 900, title: "Large · Desktop · Folder · List" };
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("ok", gallery.length, list.length);
