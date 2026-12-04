import { readFileSync, writeFileSync } from "node:fs";
const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
const must = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const SERIF = "font-family: 'Newsreader', 'New York', 'Iowan Old Style', Georgia, serif";
const ic = (d: string, w = 18, sw = 1.7, fill = "none") =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="${fill}" stroke="${fill === "none" ? "currentColor" : "none"}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="${d}"/></svg>`;
const D = {
  list: "M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01",
  grid: "M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z",
  plus: "M12 5v14M5 12h14", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0",
  info: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 11v5M12 8h.01", sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4",
  face: "M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 10v1.5M15 10v1.5M12 10v4h-1M9 16.5c1.8 1.4 4.2 1.4 6 0",
  down: "M6 9l6 6 6-6", next: "M9 7l5 5-5 5", back: "M15 6l-6 6 6 6",
};
const folderIc = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const hl = (s: string) => s.replace(/salt/gi, (m) => `<mark style="background: #F7E3E5; color: inherit; border-radius: 3px">${m}</mark>`);

interface Opt { base: string; prefix: string; label: string; cols: number; listW: number; portrait?: boolean; touch?: boolean; }

const segmented = (active: "list" | "gallery", h: number) => {
  const seg = (l: string, d: string, on: boolean) => `<button aria-label="${l}" aria-pressed="${on}" style="width: ${h + 4}px; height: ${h - 6}px; border: 0; border-radius: ${(h - 6) / 2}px; display: grid; place-items: center; ${on ? "background: #FFFFFF; color: #1C1C1E; box-shadow: 0 1px 3px rgba(40, 30, 0, 0.14)" : "background: transparent; color: #6B6458"}">${ic(d, 17)}</button>`;
  return `<div role="group" aria-label="View" style="height: ${h}px; box-sizing: border-box; padding: 3px; display: flex; gap: 2px; border-radius: ${h / 2}px; background: #EFEBE2">${seg("List", D.list, active === "list")}${seg("Gallery", D.grid, active === "gallery")}</div>`;
};
const circle = (l: string, d: string, h: number, soft = false) => `<button aria-label="${l}" style="width: ${h}px; height: ${h}px; border: 0; border-radius: ${h / 2}px; background: ${soft ? "#FBEFF0" : "transparent"}; color: ${soft ? "#9E3B4F" : "#6B6458"}; display: grid; place-items: center">${ic(d, 18, 1.9)}</button>`;

const noteData = `const today = [
{ title: 'The caravan left before the heat', time: '2:14 PM', where: 'The Salt Road', dot: '#D16988', preview: 'The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time.' },
{ title: 'Reading list', time: '1:20 PM', where: 'Fiction', dot: 'transparent', preview: 'Salt: A World History. The Dunes of Teru. Night Caravans. A short atlas of wells.' }
];
const todayRest = today.slice(1);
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

function build(o: Opt) {
  const base = readFileSync(`${dir}/${o.base}.dc.html`, "utf8");
  // ---- plain base: no row menu / panels, Fiction selected
  let plain = base;
  const m0 = plain.indexOf("<!-- Row menu");
  if (m0 > 0) plain = plain.slice(0, m0) + plain.slice(plain.indexOf("</div>\n</x-dc>"));
  plain = plain.replace(/row\(0, 'Fiction', folder, \{[^}]*\}\)/, "row(0, 'Fiction', folder, { open: true, folder: true, active: true })");
  plain = plain.replace(/(row\(2, 'The caravan left before the heat'[^\n]*?), active: true/, "$1");
  const W = Number(/width: (\d+)px; height: (\d+)px;/.exec(plain)![1]);
  const H = Number(/width: (\d+)px; height: (\d+)px;/.exec(plain)![2]);
  const margin = o.portrait ? "12px" : "12px 12px 12px 0";
  const MAIN = `<main style="position: relative; isolation: isolate; contain: paint; flex: 1; min-width: 0; margin: ${margin}; display: flex; flex-direction: column; overflow: hidden; border-radius: 14px; corner-shape: squircle; border: 1px solid #E3DCCB; background: #FFFDF8">`;
  const swapMain = (s: string, inner: string) => {
    const a = s.indexOf("<main"), b = s.indexOf("</main>") + 7;
    must(a > 0 && b > a, o.base + ": main");
    return s.slice(0, a) + inner + s.slice(b);
  };
  const withData = (s: string) => {
    must(s.includes("const recents = ["), o.base + ": data anchor");
    must(s.includes("return { actions, recents, tags,"), o.base + ": return anchor");
    return s.replace("const recents = [", noteData + "const recents = [").replace("return { actions, recents, tags,", "return { actions, recents, tags, today, todayRest, week, older,");
  };
  const out: Record<string, { title: string; html: string; w: number; h: number }> = {};
  const t = (s: string, name: string) => s.replace(/<title>[^<]*<\/title>/, `<title>${o.label} · ${name}</title>`);
  const tb = o.touch ? 40 : 36;
  const toggle = o.portrait ? `<button aria-label="Show library" style="width: 36px; height: 36px; flex-shrink: 0; border: 0; border-radius: 18px; background: transparent; color: #6B6458; display: grid; place-items: center"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM10 5v14"/></svg></button>` : "";

  // ---- Gallery
  const sect = (label: string, list: string) => `<h2 style="margin: 18px 0 14px; font-size: 22px; line-height: 28px; font-weight: 700">${label}</h2>
<div style="display: grid; grid-template-columns: repeat(${o.cols}, minmax(0, 1fr)); gap: 24px 20px">
<sc-for list="{{${list}}}" as="n" hint-placeholder-count="3">
<div style="display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0">
<div style="width: 100%; height: 132px; box-sizing: border-box; padding: 12px 12px 0; overflow: hidden; border-radius: 14px; corner-shape: squircle; border: 1px solid #E3DCCB; background: #FDFCF9; ${SERIF}; font-size: 11px; line-height: 15px; color: #6B6458"><span style="display: block; margin-bottom: 4px; font-weight: 600; color: #24221F">{{n.title}}</span>{{n.preview}}</div>
<span style="max-width: 100%; margin-top: 3px; font-size: 14px; line-height: 18px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.title}}</span>
<span style="font-size: 12px; line-height: 16px; color: #6B6458">{{n.time}}</span>
<span style="max-width: 100%; display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458">${folderIc}<span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.where}}</span><span style="width: 6px; height: 6px; flex-shrink: 0; border-radius: 3px; background: {{n.dot}}"></span></span>
</div>
</sc-for>
</div>`;
  const gal = `${MAIN}
<div style="flex: 1; min-height: 0; overflow-x: hidden; overflow-y: auto; border-radius: inherit">
<header style="position: sticky; top: 0; z-index: 2; height: 64px; box-sizing: border-box; padding: 0 20px; display: flex; align-items: center; justify-content: space-between; border-radius: 14px 14px 0 0; background: rgba(255, 253, 248, 0.88); backdrop-filter: blur(14px)">
<div style="display: flex; align-items: center; gap: 8px">${toggle}<div style="display: flex; flex-direction: column"><h1 style="margin: 0; font-size: 17px; line-height: 22px; font-weight: 600">Fiction</h1><span style="font-size: 13px; line-height: 17px; color: #6B6458">9 notes</span></div></div>
<div style="display: flex; align-items: center; gap: 8px">${segmented("gallery", tb)}<button style="height: ${tb}px; display: flex; align-items: center; gap: 6px; padding: 0 12px; border: 0; border-radius: ${tb / 2}px; background: #F3EFE6; color: #6B6458; font-family: inherit; font-size: 14px">Date edited${ic(D.down, 12, 2.4)}</button>${circle("Search", D.search, tb)}${circle("New note", D.plus, tb, true)}</div>
</header>
<div style="padding: 0 24px 40px">${sect("Today", "today")}${sect("Previous 7 days", "week")}${sect("November", "older")}</div>
</div>
</main>`;
  out.Gallery = { title: "Folder · Gallery", html: withData(t(swapMain(plain, gal), "folder gallery")), w: W, h: H };

  // ---- List (+ editor unless portrait)
  const rowHtml = (sel: boolean) => `<div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; ${sel ? "background: #FBEFF0" : ""}"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="display: flex; align-items: center; gap: 6px; font-size: 15px; line-height: 20px; font-weight: 600; ${sel ? "color: #9E3B4F" : ""}"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.title}}</span><span style="width: 6px; height: 6px; flex-shrink: 0; border-radius: 3px; background: {{n.dot}}"></span></span><span style="display: flex; gap: 8px; font-size: 13px; line-height: 18px; color: #6B6458"><span style="flex-shrink: 0">{{n.time}}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{n.preview}}</span></span><span style="display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458">${folderIc}{{n.where}}</span></div></div>`;
  const grp = (label: string, list: string) => `<h2 style="margin: 14px 12px 6px; font-size: 17px; line-height: 22px; font-weight: 700">${label}</h2><sc-for list="{{${list}}}" as="n" hint-placeholder-count="3">${rowHtml(false)}</sc-for>`;
  const listCol = `<div style="${o.portrait ? "flex: 1; min-width: 0" : `width: ${o.listW}px; flex-shrink: 0`}; display: flex; flex-direction: column; ${o.portrait ? "" : "border-right: 1px solid #E3DCCB"}">
<div style="height: 64px; flex-shrink: 0; box-sizing: border-box; padding: 0 12px 0 16px; display: flex; align-items: center; justify-content: space-between"><div style="display: flex; align-items: center; gap: 8px">${toggle}<div style="display: flex; flex-direction: column"><span style="font-size: 17px; line-height: 22px; font-weight: 600">Fiction</span><span style="font-size: 13px; line-height: 17px; color: #6B6458">9 notes</span></div></div><div style="display: flex; align-items: center; gap: 4px">${segmented("list", tb)}${circle("New note", D.plus, tb, true)}</div></div>
<div style="flex: 1; min-height: 0; overflow-y: auto; padding: 0 8px 24px">
<h2 style="margin: 4px 12px 6px; font-size: 17px; line-height: 22px; font-weight: 700">Today</h2>
<div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #FBEFF0"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="display: flex; align-items: center; gap: 6px; font-size: 15px; line-height: 20px; font-weight: 600; color: #9E3B4F"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">The caravan left before the heat</span><span style="width: 6px; height: 6px; flex-shrink: 0; border-radius: 3px; background: #D16988"></span></span><span style="display: flex; gap: 8px; font-size: 13px; line-height: 18px; color: #6B6458"><span style="flex-shrink: 0">2:14 PM</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">The dunes were still the colour of ash</span></span><span style="display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458">${folderIc}The Salt Road</span></div></div>
<sc-for list="{{todayRest}}" as="n" hint-placeholder-count="1">${rowHtml(false)}</sc-for>
${grp("Previous 7 days", "week")}${grp("November", "older")}
</div></div>`;
  let listInner = listCol;
  if (!o.portrait) {
    const i0 = plain.indexOf(">", plain.indexOf("<main")) + 1, i1 = plain.indexOf("</main>");
    let ed = plain.slice(i0, i1);
    const cut = (a: string, b: string, inclB = false) => { const x = ed.indexOf(a); if (x < 0) return; const y = inclB ? ed.indexOf(b, x) + b.length : ed.indexOf(b, x); ed = ed.slice(0, x) + ed.slice(y); };
    cut("<!-- Format panel", "<!-- Floating writing tools -->");
    cut("<!-- Floating details card", "</aside>", true);
    ed = ed.replace(' aria-pressed="true"', "");
    listInner = `${listCol}<div style="position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column">${ed}</div>`;
  }
  out.List = { title: o.portrait ? "Folder · List" : "Folder · List + editor", html: withData(t(swapMain(plain, `${MAIN}${listInner}</main>`), "folder list")), w: W, h: H };

  // ---- Search / Settings (inside the same shell; portrait gets the toggle)
  const lead = (title: string, sub = "") => `<div style="height: 64px; flex-shrink: 0; display: flex; align-items: center; gap: 8px; padding: 0 20px">${toggle}<div style="display: flex; flex-direction: column"><span style="font-size: 17px; line-height: 22px; font-weight: 600">${title}</span>${sub ? `<span style="font-size: 13px; line-height: 17px; color: #6B6458">${sub}</span>` : ""}</div></div>`;
  const res = (title: string, time: string, prev: string, where: string, sel = false) => `<div style="display: flex; flex-direction: column; gap: 2px; padding: 12px 16px; border-radius: 14px; ${sel ? "background: #FBEFF0" : ""}"><span style="font-size: 16px; line-height: 21px; font-weight: 600; ${sel ? "color: #9E3B4F" : ""}">${hl(title)}</span><span style="display: flex; gap: 8px; font-size: 14px; line-height: 19px; color: #6B6458"><span style="flex-shrink: 0">${time}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${hl(prev)}</span></span><span style="display: flex; align-items: center; gap: 5px; font-size: 13px; color: #6B6458">${folderIc}${where}</span></div>`;
  const chip = (s: string, on = false) => `<span style="height: 32px; display: flex; align-items: center; padding: 0 14px; border-radius: 16px; font-size: 14px; background: ${on ? "#E7E1D3" : "#EFEBE2"}; color: ${on ? "#1C1C1E" : "#6B6458"}">${s}</span>`;
  const sh = (s: string) => `<div style="padding: 18px 16px 6px; font-size: 13px; font-weight: 600; color: #6B6458">${s}</div>`;
  const searchBody = `<div style="flex: 1; min-height: 0; overflow-y: auto"><div style="max-width: 680px; margin: 0 auto; padding: ${o.portrait ? "20px 24px" : "28px 24px"} 40px">
<div style="height: ${o.touch ? 52 : 44}px; display: flex; align-items: center; gap: 10px; padding: 0 16px; border-radius: ${o.touch ? 26 : 22}px; background: #FDFCF9; border: 1px solid #E3DCCB; font-size: 17px"><span style="color: #6B6458">${ic(D.search, 20)}</span><span>salt</span><span style="margin-left: 1px; width: 1.5px; height: 20px; background: #D16988"></span></div>
<div style="display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap">${chip("All", true)}${chip("Notes")}${chip("Books")}${chip("Budgets")}${chip("#book")}${chip("#draft")}</div>
${sh("Top hits")}${res("The salt merchant", "Tuesday", "Hamid weighed the salt twice, and still the buyer", "The Salt Road", true)}${res("Map of the salt road", "11/19/26", "Coast, three wells, the dunes of Teru", "The Salt Road")}${res("Reading list", "1:20 PM", "Salt: A World History. The Dunes of Teru.", "Fiction")}
${sh("Books and folders")}<div style="display: flex; align-items: center; gap: 10px; padding: 10px 16px; font-size: 16px"><span style="color: #D16988">${ic(D.folder, 20, 1.7, "currentColor")}</span>${hl("The Salt Road")}<span style="margin-left: auto; font-size: 14px; color: #6B6458">3 notes</span></div>
</div></div>`;
  out.Search = { title: "Search", html: withData(t(swapMain(plain, `${MAIN}${lead("Search")}${searchBody}</main>`), "search")), w: W, h: H };

  const sw = (on: boolean) => `<span style="width: 46px; height: 28px; flex-shrink: 0; box-sizing: border-box; padding: 2px; border-radius: 14px; display: flex; justify-content: ${on ? "flex-end" : "flex-start"}; background: ${on ? "#D16988" : "#E3DCCB"}"><span style="width: 24px; height: 24px; border-radius: 12px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(40, 30, 0, 0.3)"></span></span>`;
  const sr = (l: string, sub: string, right: string, first = false) => `<div style="min-height: 56px; box-sizing: border-box; display: flex; align-items: center; gap: 12px; padding: 8px 16px; ${first ? "" : "border-top: 1px solid #EFEBE2"}"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 16px; line-height: 21px">${l}</span>${sub ? `<span style="font-size: 13px; line-height: 18px; color: #6B6458">${sub}</span>` : ""}</div>${right}</div>`;
  const val = (s: string) => `<span style="display: flex; align-items: center; gap: 4px; font-size: 15px; color: #6B6458">${s}${ic(D.next, 14, 2.2)}</span>`;
  const grpS = (title: string, rows: string[]) => `<div style="padding: 22px 8px 8px; font-size: 13px; font-weight: 600; color: #6B6458">${title}</div><div style="border-radius: 18px; corner-shape: squircle; background: #FDFCF9; border: 1px solid #E3DCCB; overflow: hidden">${rows.join("")}</div>`;
  const secs: [string, string, boolean][] = [["Account", D.user, false], ["Security", D.lock, true], ["Sync and storage", D.folder, false], ["Appearance", D.sun, false], ["Publishing", D.share, false], ["About", D.info, false]];
  const nav = `<div style="width: 232px; flex-shrink: 0; box-sizing: border-box; padding: 8px 12px; border-right: 1px solid #E3DCCB"><div style="padding: 12px 10px 14px; font-size: 20px; font-weight: 700">Settings</div>${secs.map(([n, d, on]) => `<div style="height: ${o.touch ? 44 : 38}px; display: flex; align-items: center; gap: 10px; padding: 0 10px; border-radius: 10px; font-size: 15px; ${on ? "background: #E7E1D3; font-weight: 600" : "color: #1C1C1E"}"><span style="color: ${on ? "#9E3B4F" : "#6B6458"}">${ic(d, 19)}</span>${n}</div>`).join("")}</div>`;
  const panel = `<div style="flex: 1; min-width: 0; overflow-y: auto"><div style="max-width: 560px; padding: 20px 28px 40px">
<div style="font-size: 28px; line-height: 34px; font-weight: 700; letter-spacing: -0.3px">Security</div>
${grpS("Unlocking", [sr("Require unlock on open", "Notes stay encrypted until you unlock", sw(true), true), sr("Unlock with Face ID", "", sw(true)), sr("Lock after", "", val("5 minutes")), sr("Passphrase", "Used when biometrics are unavailable", val("Change"))])}
${grpS("Encryption", [sr("Key storage", "The key never leaves this device", val("Keychain"), true), sr("Recovery key", "Print or save it somewhere safe", val("Export")), sr("Encrypt published notes", "Readers unlock with a link secret", sw(false))])}
${grpS("Danger zone", [`<div style="min-height: 52px; display: flex; align-items: center; padding: 0 16px; font-size: 16px; color: #D70015">Erase all notes on this device</div>`])}
</div></div>`;
  const setBody = o.portrait
    ? `<div style="flex: 1; min-height: 0; overflow-y: auto">${panel}</div>`
    : `<div style="flex: 1; min-height: 0; display: flex">${nav}${panel}</div>`;
  out.Settings = { title: "Settings", html: withData(t(swapMain(plain, `${MAIN}${o.portrait ? lead("Settings", "Security") : ""}${setBody}</main>`), "settings")), w: W, h: H };

  // ---- Locked (no library at all)
  const a = plain.indexOf('<div style="width:'); // root
  const rootOpen = plain.slice(a, plain.indexOf(">", a) + 1);
  const bodyEnd = plain.indexOf("</div>\n</x-dc>");
  const locked = `${plain.slice(0, a)}${rootOpen.replace("display: flex;", "display: flex; align-items: center; justify-content: center;")}
<div style="width: 360px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center">
<div style="width: 92px; height: 92px; display: grid; place-items: center; border-radius: 28px; corner-shape: squircle; background: #FDFCF9; border: 1px solid #E3DCCB; color: #9E3B4F">${ic(D.lock, 42, 1.7)}</div>
<div style="margin-top: 10px; font-size: 30px; line-height: 36px; font-weight: 700; letter-spacing: -0.3px">Notables is locked</div>
<div style="font-size: 16px; line-height: 22px; color: #6B6458">Your notes are encrypted on this device. Unlock to read them.</div>
<button style="margin-top: 22px; height: 52px; width: 280px; border: 0; border-radius: 26px; display: flex; align-items: center; justify-content: center; gap: 10px; background: #D16988; color: #FFFFFF; font-family: inherit; font-size: 17px; font-weight: 600">${ic(D.face, 22, 1.8)}Unlock</button>
<span style="margin-top: 6px; font-size: 16px; color: #9E3B4F">Use passphrase</span>
</div>
${plain.slice(bodyEnd)}`;
  out.Locked = { title: "Locked", html: withData(t(locked, "locked")), w: W, h: H };
  return out;
}

const surfaces: Opt[] = [
  { base: "Main", prefix: "Desktop", label: "Desktop app", cols: 5, listW: 340 },
  { base: "Web", prefix: "Web", label: "Web desktop", cols: 5, listW: 340 },
  { base: "Tablet", prefix: "Ipad", label: "iPad landscape", cols: 4, listW: 340, touch: true },
  { base: "Android", prefix: "Android", label: "Android tablet", cols: 4, listW: 340, touch: true },
  { base: "Portrait", prefix: "IpadPortrait", label: "iPad portrait", cols: 4, listW: 0, portrait: true, touch: true },
];
const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const made: Record<string, string[]> = {};
const sizeName: Record<string, string> = { Desktop: "Large", Web: "Large", Ipad: "Medium", Android: "Medium", IpadPortrait: "Medium" };
for (const s of surfaces) {
  const r = build(s);
  made[s.prefix] = [];
  for (const [k, v] of Object.entries(r)) {
    const f = `${s.prefix}${k}.dc.html`;
    writeFileSync(`${dir}/${f}`, v.html);
    cfg.boards[f] = { x: 0, y: 0, w: v.w, h: v.h, title: `${sizeName[s.prefix]} · ${s.label} · ${v.title}` };
    made[s.prefix].push(f);
  }
}
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log(JSON.stringify(made));
