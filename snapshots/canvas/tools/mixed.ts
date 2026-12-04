// Mixed-type "Home" folder gallery + list for iPad, iPad portrait, Android and Desktop,
// built from the existing Fiction boards so the chrome stays identical; only the notes change.
// Usage: bun snapshots/canvas/tools/mixed.ts
import { readFileSync, writeFileSync } from "node:fs";
import { docs, SERIF } from "./thumbs";
const DIR = "/home/laniina/projects/notes/snapshots/canvas/project";
const FOLDER = "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z";
type N = { key: string; title: string; when: string; prev: string; typed: boolean };
const TODAY: N[] = [
  { key: "dec", title: "December", when: "3:12 PM", prev: "$214 left of $2,744", typed: true },
  { key: "kitchen", title: "Kitchen plan", when: "2:40 PM", prev: "3 frames · 11 stickies · 1 blocker", typed: true },
  { key: "maya", title: "Maya's birthday", when: "1:05 PM", prev: "Dec 16 · in 12 days · 14 coming", typed: true },
  { key: "ideas", title: "Ideas for the garden", when: "11:32 AM", prev: "Raised beds along the south wall", typed: true },
];
const WEEK: N[] = [
  { key: "bank", title: "Lumen Bank", when: "Wednesday", prev: "la.niina · 3 fields · code 482 913", typed: true },
  { key: "tax", title: "2026 return", when: "Tuesday", prev: "Step 3 of 6 · est. refund $1,240", typed: true },
  { key: "q4", title: "Q4 forecast", when: "Sunday", prev: "3 tabs · profit $9,630 · margin 31%", typed: true },
  { key: "garden", title: "Garden sketch", when: "Saturday", prev: "3 layers · pencil and ink", typed: true },
];
const thumb = (key: string, w: number, h: number) => `<div style="width:${w}px;height:${h}px;overflow:hidden;position:relative;background:#FFFDF8"><div style="position:absolute;left:0;top:0;width:300px;height:300px;transform:scale(${w / 300});transform-origin:0 0">${docs[key]}</div></div>`;
const folderLine = (cls = "") => `<span style="max-width: 100%; display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; color: #6B6458"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${FOLDER}"/></svg><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">Home</span></span>`;

function galleryCells(ns: N[], scale: number) {
  return ns.map((n) => `<div style="display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0"><div style="width: 100%; height: 132px; box-sizing: border-box; overflow: hidden; border-radius: 12px; corner-shape: squircle; border: 1px solid #E3DCCB; background: #FFFDF8; position: relative"><div style="position:absolute;left:0;top:0;width:300px;height:300px;transform:scale(${scale});transform-origin:0 0">${docs[n.key]}</div></div><span style="max-width: 100%; margin-top: 3px; font-size: 14px; line-height: 18px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${n.title}</span><span style="font-size: 12px; line-height: 16px; color: #6B6458">${n.when}</span>${folderLine()}</div>`).join("\n");
}
function rows(ns: N[], selFirst: boolean) {
  return ns.map((n, i) => {
    const sel = selFirst && i === 0;
    return `<div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 12px; ${sel ? "background: #FBEFF0" : ""}"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px"><span style="display: flex; align-items: center; gap: 6px; font-size: 15px; line-height: 20px; font-weight: 600; ${sel ? "color: #9E3B4F" : ""}"><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${n.title}</span></span><span style="display: flex; gap: 8px; font-size: 13px; line-height: 18px; color: #6B6458"><span style="flex-shrink: 0">${n.when}</span><span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${n.prev}</span></span>${folderLine()}</div><span style="flex-shrink:0;border-radius:8px;overflow:hidden;box-shadow:0 0 0 1px #E3DCCB;display:block">${thumb(n.key, 40, 40)}</span></div>`;
  }).join("");
}
function retitle(s: string, file: string, label: string) {
  return s.replace(/<title>[^<]*<\/title>/, `<title>${label}</title>`).replace(/>Fiction<\/(h1|span)>/, ">Home</$1>");
}
const SRC: [string, string, string, number][] = [
  ["IpadGallery", "IpadList", "Medium · iPad landscape", 0.6],
  ["IpadPortraitGallery", "IpadPortraitList", "Medium · iPad portrait", 0.6],
  ["AndroidGallery", "AndroidList", "Medium · Android tablet", 0.6],
  ["DesktopGallery", "DesktopList", "Large · Desktop app", 0.62],
];
const made: string[] = [];
for (const [g, l, surf, scale] of SRC) {
  // gallery
  let s = readFileSync(`${DIR}/${g}.dc.html`, "utf8");
  const a = s.indexOf('<h2 style="margin: 18px 0 14px; font-size: 22px; line-height: 28px; font-weight: 700">Today</h2>');
  const olderIdx = s.indexOf('list="{{older}}"');
  const endTok = "</sc-for>\n</div>";
  const e = s.indexOf(endTok, olderIdx) + endTok.length;
  if (a < 0 || olderIdx < 0 || e < endTok.length) throw new Error("gallery markers " + g);
  const cols = /grid-template-columns: repeat\((\d), minmax/.exec(s.slice(a))![1];
  const grid = (ns: N[]) => `<div style="display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: 24px 20px">\n${galleryCells(ns, scale)}\n</div>`;
  const h2 = (t: string) => `<h2 style="margin: 18px 0 14px; font-size: 22px; line-height: 28px; font-weight: 700">${t}</h2>`;
  s = s.slice(0, a) + h2("Today") + "\n" + grid(TODAY) + h2("Previous 7 days") + "\n" + grid(WEEK) + s.slice(e);
  s = retitle(s, g, `${surf} · Folder · Mixed types · Gallery`).replace(/\d+ notes( · \d+ books)?/, "8 notes · 7 types");
  writeFileSync(`${DIR}/${g}Types.dc.html`, s);
  made.push(`${g}Types`);
  // list
  let t = readFileSync(`${DIR}/${l}.dc.html`, "utf8");
  const la = t.indexOf('<h2 style="margin: 4px 12px 6px; font-size: 17px; line-height: 22px; font-weight: 700">Today</h2>');
  const lo = t.indexOf('list="{{older}}"');
  const le = t.indexOf("</sc-for>", lo) + "</sc-for>".length;
  if (la < 0 || lo < 0) throw new Error("list markers " + l);
  const lh = (txt: string, top: number) => `<h2 style="margin: ${top}px 12px 6px; font-size: 17px; line-height: 22px; font-weight: 700">${txt}</h2>`;
  t = t.slice(0, la) + lh("Today", 4) + rows(TODAY, true) + lh("Previous 7 days", 14) + rows(WEEK, false) + t.slice(le);
  t = retitle(t, l, `${surf} · Folder · Mixed types · List`).replace(/>\d+ notes<\/span>/, ">8 notes</span>");
  writeFileSync(`${DIR}/${l}Types.dc.html`, t);
  made.push(`${l}Types`);
}
console.log("wrote", made.join(", "));
void SERIF;
