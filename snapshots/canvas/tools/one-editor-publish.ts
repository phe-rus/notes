// Builds publish/canvas.json = live canvas + the one-editor boards, minus the replaced per-type boards.
// Brand boards that were never published stay out. Usage: bun tools/one-editor-publish.ts <live canvas.json>
import { readFileSync } from "node:fs";
const live = JSON.parse(readFileSync(process.argv[2], "utf8"));
const loc = JSON.parse(readFileSync("/home/laniina/projects/notes/snapshots/canvas/project/canvas.json", "utf8"));
const old = ["PhoneNoteSheet","PhoneNoteBudget","PhoneNoteTax","PhoneNotePlan","PhoneNoteBirthday","PhoneNoteDraw","PhoneNoteImage","TabletBudget","TabletSheet","TabletPlan","DesktopBudget","DesktopSheet","DesktopPlan","AndroidBudget","AndroidSheet","AndroidPlan","PortraitBudget","PortraitSheet","PortraitPlan","DuoSheet"];
for (const o of old) delete live.boards[`${o}.dc.html`];
const added: string[] = [];
for (const [k, b] of Object.entries<any>(loc.boards)) if (!live.boards[k] && /^(Phone(Tags|DbCalendar|DbGallery|NoteMixed|NoteGallery|NoteTemplates|NoteInsert|NoteSheetBlock|NoteInk|NoteDate|NoteForm|NoteLinks|Graph|DbTable|DbBoard|Capture)|(Tablet|Desktop|Android|Portrait)(Mixed|Database|Graph)|DuoMixed)\.dc\.html$/.test(k)) { live.boards[k] = { ...b }; added.push(k); }
live.boards["PhoneNotePass.dc.html"].title = loc.boards["PhoneNotePass.dc.html"].title;
const src = readFileSync("/home/laniina/projects/notes/snapshots/canvas/tools/reorg.ts", "utf8");
const body = src.slice(src.indexOf("const secs:Sec[]=[") + "const secs:Sec[]=[".length, src.indexOf("\n];") + 1);
const S = (title: string, files: string) => ({ title, files: files.split(/\s+/) });
const secs: { title: string; files: string[] }[] = eval("[" + body + "]");
const have = new Set(Object.keys(live.boards));
const placed = new Set<string>();
const out = secs.map((s) => ({ title: s.title, files: s.files.filter((f) => have.has(f + ".dc.html")) })).filter((s) => s.files.length);
out.forEach((s) => s.files.forEach((f) => placed.add(f + ".dc.html")));
const left = [...have].filter((k) => !placed.has(k));
if (left.length) out.push({ title: "Brand · Final logo", files: left.map((k) => k.replace(".dc.html", "")) });
let y = 0; const notes: any = { t1: live.notes.t1 }; const noteOrder = ["t1"]; const order: string[] = [];
out.forEach((s, i) => { let x = 0, maxH = 0; for (const f of s.files) { const k = f + ".dc.html"; const b = live.boards[k]; b.x = x; b.y = y; x += b.w + 100; maxH = Math.max(maxH, b.h); order.push(k); } const id = "sec" + i; notes[id] = { kind: "title1", maxW: 1100, text: s.title, w: 240, x: 0, y: y - 110 }; noteOrder.push(id); y += maxH + 240; });
live.notes = notes; live.noteOrder = noteOrder; live.order = order;
await Bun.write("/home/laniina/projects/notes/snapshots/canvas/publish/canvas.json", JSON.stringify(live, null, 2));
console.log("boards", Object.keys(live.boards).length, "added", added.length, "leftover", left);
