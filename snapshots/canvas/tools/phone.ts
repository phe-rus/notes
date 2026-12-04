import { readFileSync, writeFileSync } from "node:fs";
const dir = "/home/laniina/projects/notes/snapshots/canvas/project";
const head = readFileSync(`${dir}/Portrait.dc.html`, "utf8").split("\n").slice(0, 17).join("\n").replace(/<title>[^<]*<\/title>/, "<title>__T__</title>");
const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, sans-serif";
const SERIF = "'Newsreader', 'New York', 'Iowan Old Style', Georgia, serif";
const D = {
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  doc: "M7 3h7l4 4v14H7z M14 3v4h4 M9.5 12h5 M9.5 15.5h5",
  book: "M6 4h11a1 1 0 0 1 1 1v14H7a2 2 0 0 0-2 2V5a1 1 0 0 1 1-1z M5 19a2 2 0 0 1 2-2h11",
  compose: "M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6 M17.5 3.5l3 3L12 15l-4 1 1-4z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4",
  back: "M15 6l-6 6 6 6", next: "M9 6l6 6-6 6", down: "M6 9l6 6 6-6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  list: "M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01",
  grid: "M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z",
  trash: "M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10 11v6M14 11v6",
  history: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2",
  share: "M12 15V4M8 8l4-4 4 4M6 12v7h12v-7",
  checklist: "M4 7l1.5 1.5L8 6M4 15l1.5 1.5L8 14M12 7h8M12 15h8",
  table: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM3 10h18M3 15h18M10 10v10",
  link: "M10 14a4 4 0 0 0 5.5 0l3-3a4 4 0 0 0-5.5-5.5L11.5 7M14 10a4 4 0 0 0-5.5 0l-3 3a4 4 0 0 0 5.5 5.5L12.5 17",
  photo: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM7.5 10a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M3 17l5-4 4 3 3-2 6 4",
  audio: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  markup: "M4 20l1-4L17 4a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z",
  tick: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M8.5 12.5l2.5 2.5 4.5-5",
  ring: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  face: "M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 10v1.5M15 10v1.5M12 10v4h-1M9 16.5c1.8 1.4 4.2 1.4 6 0",
};
const ic = (d: string, size = 20, o: { fill?: string; sw?: number; color?: string } = {}) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${o.fill ?? "none"}" stroke="${o.fill ? "none" : "currentColor"}" stroke-width="${o.sw ?? 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0${o.color ? "; color: " + o.color : ""}"><path d="${d}"/></svg>`;
const folderIc = (size = 22) => ic(D.folder, size, { fill: "#D16988" });
const circ = (label: string, d: string, o: { soft?: boolean; size?: number } = {}) =>
  `<button aria-label="${label}" style="width: ${o.size ?? 44}px; height: ${o.size ?? 44}px; flex-shrink: 0; border: 0; border-radius: 50%; display: grid; place-items: center; background: ${o.soft ? "#FBEFF0" : "rgba(253, 252, 249, 0.92)"}; color: ${o.soft ? "#9E3B4F" : "#1C1C1E"}; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.14), 0 2px 8px rgba(40, 30, 0, 0.08)">${ic(d, 20, { sw: 1.9 })}</button>`;
const card = (rows: string[]) =>
  `<div style="border-radius: 20px; corner-shape: squircle; overflow: hidden; background: #FDFCF9; border: 1px solid #E3DCCB">${rows.map((r, i) => `<div style="${i ? "border-top: 1px solid #EFEBE2" : ""}">${r}</div>`).join("")}</div>`;
const row = (icon: string, label: string, right = "", o: { chev?: boolean; color?: string } = {}) =>
  `<div style="height: 52px; display: flex; align-items: center; gap: 12px; padding: 0 14px 0 16px; font-size: 17px; color: ${o.color ?? "#1C1C1E"}">${icon}<span style="flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${label}</span><span style="font-size: 16px; color: #6B6458">${right}</span>${o.chev === false ? "" : ic(D.next, 16, { color: "#B7AE9C", sw: 2.2 })}</div>`;
const section = (t: string) => `<div style="padding: 22px 20px 8px; font-size: 13px; line-height: 18px; font-weight: 600; color: #6B6458; letter-spacing: 0.2px">${t}</div>`;
const chip = (t: string, on = false) => `<span style="height: 32px; display: flex; align-items: center; padding: 0 14px; border-radius: 16px; font-size: 15px; background: ${on ? "#E7E1D3" : "#EFEBE2"}; color: ${on ? "#1C1C1E" : "#6B6458"}">${t}</span>`;
const bottomBar = (hint = "Search") => `<div style="position: absolute; left: 16px; right: 16px; bottom: 24px; z-index: 6; display: flex; gap: 10px; align-items: center">
<div style="flex: 1; height: 48px; display: flex; align-items: center; gap: 10px; padding: 0 16px; border-radius: 24px; background: rgba(253, 252, 249, 0.94); box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.14), 0 6px 20px rgba(40, 30, 0, 0.1); color: #6B6458; font-size: 17px">${ic(D.search, 20)}${hint}</div>
${circ("New note", D.compose, { soft: true, size: 48 })}
</div>`;
const frame = (inner: string, bg = "#F3EFE6") =>
  `<div style="width: 393px; height: 852px; box-sizing: border-box; position: relative; isolation: isolate; contain: paint; overflow: hidden; background: ${bg}; color: #1C1C1E; font-family: ${SANS}; font-size: 17px; line-height: 22px">\n${inner}\n</div>`;
const largeTitle = (t: string, sub = "") => `<div style="padding: 4px 20px 0"><div style="font-size: 34px; line-height: 41px; font-weight: 700; letter-spacing: -0.4px">${t}</div>${sub ? `<div style="font-size: 15px; line-height: 20px; color: #6B6458; margin-top: 2px">${sub}</div>` : ""}</div>`;
const topBar = (l: string, r: string) => `<div style="height: 60px; padding: 14px 16px 0; display: flex; align-items: center; justify-content: space-between">${l}<div style="display: flex; gap: 10px">${r}</div></div>`;

// ---------- data
const tree = [["Fiction", "9"], ["Home", "4"], ["Travel", "6"], ["Scratch", "2"]];
const sub = [["The Salt Road", D.book, "3"], ["Reading list", D.book, "4"]];
const noteRow = (title: string, time: string, prev: string, where: string, o: { dot?: string; sel?: boolean } = {}) =>
  `<div style="padding: 11px 16px 12px; display: flex; flex-direction: column; gap: 2px"><span style="display: flex; align-items: center; gap: 6px; font-size: 17px; line-height: 22px; font-weight: 600"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${title}</span>${o.dot ? `<span style="width: 7px; height: 7px; border-radius: 4px; flex-shrink: 0; background: ${o.dot}"></span>` : ""}</span><span style="display: flex; gap: 8px; font-size: 15px; line-height: 20px; color: #6B6458"><span style="flex-shrink: 0">${time}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${prev}</span></span><span style="display: flex; align-items: center; gap: 5px; font-size: 13px; line-height: 18px; color: #6B6458">${ic(D.folder, 12, { fill: "#D16988" })}${where}</span></div>`;
const NOTES: [string, string, string, string, string?][] = [
  ["The caravan left before the heat", "2:14 PM", "The dunes were still the colour of ash", "The Salt Road", "#D16988"],
  ["Reading list", "1:20 PM", "Salt: A World History. The Dunes of Teru.", "Fiction"],
  ["The salt merchant", "Tuesday", "Hamid weighed the salt twice, and still", "The Salt Road", "#248A3D"],
  ["Leaving the coast", "Monday", "They left before the tide turned, with the", "The Salt Road", "#248A3D"],
  ["Chapter plan", "Sunday", "1 The coast. 2 The merchant. 3 The heat.", "Fiction"],
  ["Imara, character notes", "11/24/26", "Counts things when afraid. Carries her", "Fiction"],
];

// ---------- screens
const boards: Record<string, { title: string; html: string }> = {};

boards.PhoneLibrary = { title: "Compact · Phone · Library", html: frame(`
${topBar(`<div style="width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: #F7E3E5; color: #9E3B4F; font-weight: 600; font-size: 16px">L</div>`, circ("New folder", "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M12 11v5 M9.5 13.5h5"))}
${largeTitle("Library")}
<div style="padding: 14px 16px 0">${card([row(ic(D.doc, 22, { color: "#6B6458" }), "All notes", "72"), row(ic(D.history, 22, { color: "#6B6458" }), "Recents", "3")])}</div>
${section("Notebook")}
<div style="padding: 0 16px">${card(tree.map(([n, c]) => row(folderIc(), n, c)))}</div>
<div style="padding: 16px 16px 0">${card([row(ic(D.trash, 22, { color: "#D70015" }), "Recently deleted", "30d", { color: "#D70015" })])}</div>
${section("Tags")}
<div style="padding: 0 16px; display: flex; flex-wrap: wrap; gap: 8px">${chip("All Tags", true)}${chip("#book")}${chip("#ideas")}${chip("#draft")}</div>
${bottomBar()}`) };

boards.PhoneFolderList = { title: "Compact · Phone · Folder · List", html: frame(`
${topBar(circ("Library", D.back), circ("View", D.more))}
${largeTitle("Fiction", "9 notes · 2 books")}
<div style="padding: 14px 16px 0">${card(sub.map(([n, d, c]) => row(ic(d as string, 22, { color: "#D16988" }), n as string, c as string)))}</div>
<div style="padding: 20px 20px 4px; font-size: 20px; font-weight: 700">Today</div>
<div style="margin: 0 16px">${card(NOTES.slice(0, 2).map((n) => noteRow(n[0], n[1], n[2], n[3], { dot: n[4] })))}</div>
<div style="padding: 20px 20px 4px; font-size: 20px; font-weight: 700">Previous 7 days</div>
<div style="margin: 0 16px">${card(NOTES.slice(2, 5).map((n) => noteRow(n[0], n[1], n[2], n[3], { dot: n[4] })))}</div>
${bottomBar()}`) };

const gcard = (t: string, time: string, prev: string) => `<div style="display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0"><div style="width: 100%; height: 112px; box-sizing: border-box; padding: 9px 9px 0; overflow: hidden; border-radius: 14px; corner-shape: squircle; background: #FDFCF9; border: 1px solid #E3DCCB; font-family: ${SERIF}; font-size: 9px; line-height: 12px; color: #6B6458"><b style="display: block; margin-bottom: 3px; color: #24221F">${t}</b>${prev}</div><span style="margin-top: 4px; max-width: 100%; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${t}</span><span style="font-size: 12px; color: #6B6458">${time}</span></div>`;
const gal = (rows: [string, string, string][]) => `<div style="padding: 0 16px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 10px">${rows.map((r) => gcard(...r)).join("")}</div>`;
boards.PhoneFolderGallery = { title: "Compact · Phone · Folder · Gallery", html: frame(`
${topBar(circ("Library", D.back), circ("View", D.more))}
${largeTitle("Fiction", "9 notes · 2 books")}
<div style="padding: 18px 20px 12px; font-size: 20px; font-weight: 700">Today</div>
${gal([["The caravan left before the heat", "2:14 PM", "The dunes were still the colour of ash and the camels walked as if they were asleep."], ["Reading list", "1:20 PM", "Salt: A World History. The Dunes of Teru. Night Caravans."], ["Chapter plan", "11:05 AM", "1 The coast. 2 The merchant. 3 The heat. 4 The well."]])}
<div style="padding: 22px 20px 12px; font-size: 20px; font-weight: 700">Previous 7 days</div>
${gal([["The salt merchant", "Tuesday", "Hamid weighed the salt twice, and still the buyer said the scale was wrong."], ["Leaving the coast", "Monday", "They left before the tide turned, with the harbour bells still ringing."], ["Imara, notes", "Sunday", "Counts things when afraid. Carries her mother's compass."]])}
${bottomBar()}`) };

const tools = [D.checklist, D.table, D.link, D.photo, D.audio, D.markup];
const toolsBar = `<div style="position: absolute; left: 16px; right: 16px; bottom: 24px; z-index: 6; height: 52px; box-sizing: border-box; padding: 6px; display: flex; align-items: center; justify-content: space-between; border-radius: 26px; corner-shape: squircle; background: rgba(253, 252, 249, 0.94); box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.14), 0 8px 24px rgba(40, 30, 0, 0.12)"><span style="width: 44px; height: 40px; display: grid; place-items: center; font-size: 17px; font-weight: 500">Aa</span>${tools.map((d) => `<span style="width: 40px; height: 40px; display: grid; place-items: center; color: #24221F">${ic(d, 22, { sw: 1.9 })}</span>`).join("")}</div>`;
const article = `<div style="padding: 4px 22px 0"><div style="font-size: 13px; line-height: 18px; color: #6B6458">The Salt Road · Chapter 3</div><div style="margin: 6px 0 14px; font-family: ${SERIF}; font-size: 30px; line-height: 36px; font-weight: 500; letter-spacing: -0.3px">The caravan left before the heat</div><p style="margin: 0 0 16px; font-family: ${SERIF}; font-size: 19px; line-height: 30px; color: #24221F">The dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time, because counting was the only part of the journey she could control.</p><p style="margin: 0; font-family: ${SERIF}; font-size: 19px; line-height: 30px; color: #24221F">By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about.</p></div>`;
const noteTop = `<div style="height: 60px; padding: 14px 16px 0; display: flex; align-items: center; justify-content: space-between">${circ("Back", D.back)}<div style="display: flex; align-items: center; gap: 8px"><span style="height: 36px; display: flex; align-items: center; gap: 6px; padding: 0 14px; border-radius: 18px; background: rgba(253, 252, 249, 0.92); box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.14); font-size: 15px">${ic(D.history, 16)}Draft 4</span>${circ("Publish", D.share, { soft: true, size: 44 })}${circ("More", D.more)}</div></div>`;
boards.PhoneNote = { title: "Compact · Phone · Note editor", html: frame(`${noteTop}\n${article}\n${toolsBar}`, "#FFFDF8") };

const seg = (a: string) => `<div style="height: 36px; box-sizing: border-box; padding: 3px; display: flex; gap: 2px; border-radius: 18px; background: #EFEBE2">${["Versions", "Outline", "Publishing"].map((t) => `<span style="flex: 1; display: grid; place-items: center; border-radius: 15px; font-size: 14px; font-weight: ${t === a ? 600 : 500}; ${t === a ? "background: #FFFFFF; box-shadow: 0 1px 3px rgba(40, 30, 0, 0.14)" : "color: #6B6458"}">${t}</span>`).join("")}</div>`;
const ver = (n: string, w: string, cur = false) => `<div style="height: 48px; display: flex; align-items: center; gap: 12px; padding: 0 16px; font-size: 17px; font-weight: ${cur ? 600 : 400}">${ic(D.history, 20, { color: "#6B6458" })}<span style="flex: 1">${n}</span><span style="font-size: 15px; font-weight: 400; color: #6B6458">${w}</span></div>`;
boards.PhoneDetails = { title: "Compact · Phone · Note details sheet", html: frame(`${noteTop}\n${article}
<div aria-hidden="true" style="position: absolute; inset: 0; z-index: 8; background: rgba(28, 28, 30, 0.22)"></div>
<div style="position: absolute; left: 8px; right: 8px; bottom: 8px; z-index: 9; box-sizing: border-box; padding: 8px 16px 22px; border-radius: 34px; corner-shape: squircle; background: #F3EFE6; box-shadow: 0 0 0 0.5px rgba(40, 30, 0, 0.16), 0 20px 60px rgba(40, 30, 0, 0.28)">
<div style="width: 38px; height: 5px; margin: 0 auto 14px; border-radius: 3px; background: #CFC6B2"></div>
<div style="display: flex; align-items: center; justify-content: space-between; padding: 0 4px 12px"><span style="font-size: 20px; font-weight: 700">Details</span>${circ("Done", D.tick, { size: 40 })}</div>
${seg("Versions")}
<div style="margin-top: 12px">${card([ver("Draft 4", "Now", true), ver("Draft 3", "Yesterday"), ver("Draft 2", "Mon")])}</div>
<div style="margin-top: 14px; padding: 0 4px; font-size: 13px; color: #6B6458">Since Draft 3 <span style="color: #248A3D">+214</span> <span style="color: #D70015">−12</span> · 214 words · Saved · encrypted</div>
</div>`, "#FFFDF8") };

boards.PhoneSearch = { title: "Compact · Phone · Search", html: frame(`
<div style="padding: 14px 16px 0; display: flex; align-items: center; gap: 12px"><div style="flex: 1; height: 44px; display: flex; align-items: center; gap: 10px; padding: 0 14px; border-radius: 22px; background: #FDFCF9; border: 1px solid #E3DCCB">${ic(D.search, 20, { color: "#6B6458" })}<span>salt</span></div><span style="font-size: 17px; color: #9E3B4F">Cancel</span></div>
<div style="padding: 14px 16px 0; display: flex; gap: 8px">${chip("All", true)}${chip("Notes")}${chip("Books")}${chip("Budgets")}${chip("#book")}</div>
${section("Top hits")}
<div style="margin: 0 16px">${card([noteRow("The <mark style='background: #F7E3E5; color: inherit'>salt</mark> merchant", "Tuesday", "Hamid weighed the <mark style='background: #F7E3E5; color: inherit'>salt</mark> twice", "The Salt Road", "#248A3D"), noteRow("Map of the <mark style='background: #F7E3E5; color: inherit'>salt</mark> road", "11/19/26", "Coast, three wells, the dunes of Teru", "The Salt Road"), noteRow("Reading list", "1:20 PM", "<mark style='background: #F7E3E5; color: inherit'>Salt</mark>: A World History. The Dunes", "Fiction")])}</div>
${section("Folders")}
<div style="padding: 0 16px">${card([row(ic(D.book, 22, { color: "#D16988" }), "The <mark style='background: #F7E3E5; color: inherit'>Salt</mark> Road", "3")])}</div>`) };

boards.PhoneLocked = { title: "Compact · Phone · Locked", html: frame(`
<div style="height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 0 40px; text-align: center">
<div style="width: 84px; height: 84px; display: grid; place-items: center; border-radius: 26px; corner-shape: squircle; background: #FDFCF9; border: 1px solid #E3DCCB; color: #9E3B4F">${ic(D.lock, 38, { sw: 1.7 })}</div>
<div style="margin-top: 8px; font-size: 28px; line-height: 34px; font-weight: 700; letter-spacing: -0.3px">Notables is locked</div>
<div style="font-size: 16px; line-height: 22px; color: #6B6458">Your notes are encrypted on this device. Unlock to read them.</div>
<button style="margin-top: 22px; height: 52px; width: 100%; border: 0; border-radius: 26px; display: flex; align-items: center; justify-content: center; gap: 10px; background: #D16988; color: #FFFFFF; font-family: inherit; font-size: 17px; font-weight: 600">${ic(D.face, 22, { sw: 1.8 })}Unlock</button>
<span style="margin-top: 6px; font-size: 16px; color: #9E3B4F">Use passphrase</span>
</div>`) };

const sw = (on: boolean) => `<span style="width: 51px; height: 31px; flex-shrink: 0; box-sizing: border-box; padding: 2px; border-radius: 16px; display: flex; justify-content: ${on ? "flex-end" : "flex-start"}; background: ${on ? "#D16988" : "#E3DCCB"}"><span style="width: 27px; height: 27px; border-radius: 14px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(40, 30, 0, 0.3)"></span></span>`;
const srow = (ico: string, l: string, right: string) => `<div style="min-height: 52px; display: flex; align-items: center; gap: 12px; padding: 0 14px 0 16px; font-size: 17px"><span style="color: #6B6458">${ico}</span><span style="flex: 1">${l}</span>${right}</div>`;
const val = (s: string) => `<span style="display: flex; align-items: center; gap: 4px; font-size: 16px; color: #6B6458">${s}${ic(D.next, 16, { color: "#B7AE9C", sw: 2.2 })}</span>`;
boards.PhoneSettings = { title: "Compact · Phone · Settings", html: frame(`
${topBar(circ("Library", D.back), "")}
${largeTitle("Settings")}
<div style="padding: 14px 16px 0">${card([`<div style="height: 76px; display: flex; align-items: center; gap: 14px; padding: 0 16px"><div style="width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; background: #F7E3E5; color: #9E3B4F; font-weight: 600; font-size: 20px">L</div><div style="flex: 1"><div style="font-weight: 600">la niina</div><div style="font-size: 14px; color: #6B6458">Local notebook · Encrypted</div></div>${ic(D.next, 16, { color: "#B7AE9C", sw: 2.2 })}</div>`])}</div>
${section("Security")}
<div style="padding: 0 16px">${card([srow(ic(D.lock, 22), "Require unlock", sw(true)), srow(ic(D.face, 22), "Face ID", sw(true)), srow(ic(D.history, 22), "Lock after", val("5 min"))])}</div>
${section("Notebook")}
<div style="padding: 0 16px">${card([srow(ic(D.folder, 22), "Sync and storage", val("This device")), srow(ic(D.share, 22), "Publishing", val("2 live")), srow(ic(D.photo, 22), "Appearance", val("Paper"))])}</div>
<div style="padding: 22px 16px 0">${card([srow(ic(D.doc, 22), "About Notables", val("1.0"))])}</div>`) };

// ---------- write boards
const cfgPath = `${dir}/canvas.json`;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
let x = 0;
const y = 3654 + 800 + 220;
const names = Object.keys(boards);
for (const k of names) {
  const b = boards[k];
  const out = `${head.replace("__T__", b.title)}\n${b.html}\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":393,"height":852}}'>\nclass Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}\n</script>\n</body>\n</html>\n`;
  writeFileSync(`${dir}/${k}.dc.html`, out);
  cfg.boards[`${k}.dc.html`] = { x, y, w: 393, h: 852, title: b.title };
  x += 393 + 100;
}
cfg.order = [...cfg.order.filter((n: string) => !names.map((k) => k + ".dc.html").includes(n)), ...names.map((k) => k + ".dc.html")];
cfg.notes.row4 = { x: 0, y: y - 110, text: "Phone", kind: "title1", maxW: 600 };
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("ok", names.join(","), y);
