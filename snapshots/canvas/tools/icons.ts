import { readFileSync, writeFileSync } from "node:fs";
const f = "/home/laniina/projects/notes/snapshots/canvas/project/Main.dc.html";
let s = readFileSync(f, "utf8");
const must = (a: string, b: string, all = false) => {
  if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 60));
  s = all ? s.split(a).join(b) : s.replace(a, b);
};
// tools array
const start = s.indexOf("const tools = [");
const end = s.indexOf("];", start) + 2;
const tools = `const tools = [
{ label: 'Checklist', d: 'M4 7l1.5 1.5L8 6M4 15l1.5 1.5L8 14M12 7h8M12 15h8' },
{ label: 'Table', d: 'M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM3 10h18M3 15h18M10 10v10' },
{ label: 'Link', d: 'M10 14a4 4 0 0 0 5.5 0l3-3a4 4 0 0 0-5.5-5.5L11.5 7M14 10a4 4 0 0 0-5.5 0l-3 3a4 4 0 0 0 5.5 5.5L12.5 17' },
{ label: 'Photo', d: 'M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM7.5 10a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M3 17l5-4 4 3 3-2 6 4' },
{ label: 'Audio', d: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3' },
{ label: 'Markup', d: 'M4 20l1-4L17 4a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3' }
];`;
s = s.slice(0, start) + tools + s.slice(end);
// header: attach + history
must("M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7",
     "M20 11.5l-8 8a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8");
must("M4 12a8 8 0 1 0 3-6.2 M4 4v4h4 M12 8v4l3 2",
     "M3.5 14.97C4.72 18.48 8.07 21 12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9c-3.7 0-7.1 2.68-8.31 5.5M12 7v5l3 2M7.5 8.74s-3.69.56-4.25 0-.0-4.24 0-4.24", true);
writeFileSync(f, s);
console.log("ok");
