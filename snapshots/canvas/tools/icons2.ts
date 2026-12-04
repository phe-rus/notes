import { readFileSync, writeFileSync } from "node:fs";
const f = "/home/laniina/projects/notes/snapshots/canvas/project/Main.dc.html";
let s = readFileSync(f, "utf8");
const bad = "M3.5 14.97C4.72 18.48 8.07 21 12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9c-3.7 0-7.1 2.68-8.31 5.5M12 7v5l3 2M7.5 8.74s-3.69.56-4.25 0-.0-4.24 0-4.24";
const good = "M3.5 14.97C4.72 18.48 8.07 21 12 21C16.97 21 21 16.97 21 12C21 7.03 16.97 3 12 3C8.3 3 4.9 5.68 3.69 8.5M12 7V12L15 14M7.5 8.74C7.5 8.74 3.81 9.3 3.25 8.74C2.7 8.18 3.25 4.5 3.25 4.5";
if (!s.includes(bad)) throw new Error("bad history path not found");
s = s.split(bad).join(good);
// settings gear -> PassUI settings
const a = s.indexOf('<circle cx="12" cy="12" r="3"/><path d="M19.4 15');
if (a < 0) throw new Error("gear not found");
const b = s.indexOf("</svg>", a);
const gear = '<path d="M21 14.1C21.5 14 21.8 13.9 21.9 13.75C22 13.6 22 13.4 22 12.97V11.03C22 10.6 22 10.38 21.9 10.25C21.8 10.11 21.5 10.04 21 9.9C19.06 9.38 17.84 7.34 18.34 5.4C18.48 4.87 18.55 4.6 18.48 4.45C18.42 4.29 18.23 4.18 17.85 3.97L16.13 2.99C15.75 2.78 15.57 2.67 15.4 2.69C15.23 2.71 15.04 2.9 14.67 3.28C13.21 4.73 10.79 4.73 9.33 3.28C8.96 2.9 8.77 2.71 8.6 2.69C8.43 2.67 8.25 2.78 7.88 2.99L6.15 3.97C5.77 4.18 5.58 4.29 5.52 4.45C5.45 4.6 5.52 4.87 5.66 5.4C6.16 7.34 4.94 9.38 2.99 9.9C2.47 10.04 2.21 10.11 2.1 10.25C2 10.38 2 10.6 2 11.03V12.97C2 13.4 2 13.6 2.1 13.75C2.21 13.89 2.47 13.96 2.99 14.1C4.94 14.62 6.16 16.66 5.66 18.6C5.52 19.13 5.45 19.4 5.52 19.55C5.58 19.71 5.77 19.82 6.15 20.03L7.87 21.01C8.25 21.22 8.43 21.33 8.6 21.31C8.77 21.29 8.96 21.1 9.33 20.72C10.79 19.26 13.21 19.26 14.67 20.72C15.05 21.1 15.23 21.29 15.4 21.31C15.57 21.33 15.75 21.22 16.13 21.01L17.85 20.03C18.23 19.82 18.42 19.71 18.49 19.55C18.55 19.4 18.48 19.13 18.34 18.6C17.84 16.66 19.06 14.62 21 14.1Z"/><path d="M15.5 12C15.5 13.93 13.93 15.5 12 15.5C10.07 15.5 8.5 13.93 8.5 12C8.5 10.07 10.07 8.5 12 8.5C13.93 8.5 15.5 10.07 15.5 12Z"/>';
s = s.slice(0, a) + gear + s.slice(b);
// bar buttons a touch roomier, hint count for six tools
s = s.replace('hint-placeholder-count="4">\n<button aria-label="{{t.label}}" style="width: 40px; height: 40px;', 'hint-placeholder-count="6">\n<button aria-label="{{t.label}}" style="width: 40px; height: 40px;');
writeFileSync(f, s);
console.log("ok");
