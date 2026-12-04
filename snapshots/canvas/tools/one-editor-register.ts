// Registers the one-editor boards in canvas.json, drops the per-type editor boards they replace, then run tools/reorg.ts.
import { readFileSync, rmSync, existsSync } from "node:fs";
const DIR = "/home/laniina/projects/notes/snapshots/canvas/project";
const p = `${DIR}/canvas.json`;
const j = JSON.parse(readFileSync(p, "utf8"));
const old = ["PhoneNoteSheet","PhoneNoteBudget","PhoneNoteTax","PhoneNotePlan","PhoneNoteBirthday","PhoneNoteDraw","PhoneNoteImage","TabletBudget","TabletSheet","TabletPlan","DesktopBudget","DesktopSheet","DesktopPlan","AndroidBudget","AndroidSheet","AndroidPlan","PortraitBudget","PortraitSheet","PortraitPlan","DuoSheet"];
for (const o of old) { delete j.boards[`${o}.dc.html`]; if (existsSync(`${DIR}/${o}.dc.html`)) rmSync(`${DIR}/${o}.dc.html`); }
const phone = ["PhoneNoteMixed","PhoneTags","PhoneDbCalendar","PhoneDbGallery","PhoneNoteGallery","PhoneNoteTemplates","PhoneNoteInsert","PhoneNoteSheetBlock","PhoneNoteInk","PhoneNotePass","PhoneNoteDate","PhoneNoteForm","PhoneNoteLinks","PhoneGraph","PhoneDbTable","PhoneDbBoard","PhoneCapture"];
const size: Record<string, [number, number]> = { Tablet: [1194, 834], Desktop: [1440, 900], Android: [1280, 800], Portrait: [834, 1194] };
const adds: [string, number, number][] = phone.map((n) => [n, 393, 852]);
for (const [k, [w, h]] of Object.entries(size)) for (const s of ["Mixed", "Database", "Graph"]) adds.push([`${k}${s}`, w, h]);
adds.push(["DuoMixed", 1480, 960]);
for (const [n, w, h] of adds) {
  const html = readFileSync(`${DIR}/${n}.dc.html`, "utf8");
  const title = html.match(/<title>([^<]*)<\/title>/)![1];
  const prev = j.boards[`${n}.dc.html`];
  j.boards[`${n}.dc.html`] = { h, title, w, x: prev?.x ?? 0, y: prev?.y ?? 0 };
}
await Bun.write(p, JSON.stringify(j, null, 2));
console.log("registered", adds.length, "removed", old.length);
