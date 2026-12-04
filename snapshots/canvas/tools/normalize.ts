// Snap ad-hoc border radii and icon stroke weights to the design system steps.
// Idempotent. Usage: bun snapshots/canvas/tools/normalize.ts [--dry]
//
// Radii:   pills/circles (radius >= half the element height, height <= 64)  -> 999px
//          tiny details (<= 6px)                                            -> unchanged
//          everything else                                                  -> nearest of 8 / 12 / 16 / 20 / 24 (>= 28 unchanged)
// Strokes: icons >= 16px -> 1.8;  icons <= 15px -> 2.2;  0 / 3 / 4 (dots, solid fills) unchanged
import { readFileSync, writeFileSync } from "node:fs";

const DIR = "/home/laniina/projects/notes/snapshots/canvas/project";
const dry = process.argv.includes("--dry");
const STEPS = [8, 12, 16, 20, 24];

function snapRadius(n: number): number {
  if (n <= 6 || n >= 28) return n;
  let best = STEPS[0];
  for (const s of STEPS) if (Math.abs(s - n) < Math.abs(best - n) || (Math.abs(s - n) === Math.abs(best - n) && s > best)) best = s;
  return best;
}

function fixStyle(style: string): string {
  const h = /(?:^|;)\s*height:\s*([0-9.]+)px/.exec(style);
  const height = h ? parseFloat(h[1]) : null;
  return style.replace(/border-radius:\s*([^;"]+)/g, (_m, val: string) => {
    const parts = val.trim().split(/\s+/);
    if (parts.some((p) => !/^[0-9.]+px$|^0$/.test(p))) return `border-radius: ${val}`; // %, em, 999px etc: leave
    const nums = parts.map((p) => parseFloat(p));
    const single = nums.length === 1;
    if (single && height !== null && height <= 64 && nums[0] >= height / 2 - 1 && nums[0] > 6) return "border-radius: 999px";
    return "border-radius: " + nums.map((n) => (n === 0 ? "0" : snapRadius(n) + "px")).join(" ");
  });
}

function fixSvg(tag: string): string {
  const w = /\bwidth="([0-9.]+)"/.exec(tag);
  const sw = /\bstroke-width="([0-9.]+)"/.exec(tag);
  if (!w || !sw) return tag;
  const size = parseFloat(w[1]);
  const s = parseFloat(sw[1]);
  if (s === 0 || s >= 3) return tag;
  const target = size >= 16 ? "1.8" : "2.2";
  if (size > 40) return tag; // illustrations, not icons
  return tag.replace(/\bstroke-width="[0-9.]+"/, `stroke-width="${target}"`);
}

const canvas = JSON.parse(readFileSync(`${DIR}/canvas.json`, "utf8"));
let changed = 0;
let radii = 0;
let strokes = 0;
for (const f of canvas.order as string[]) {
  const src = readFileSync(`${DIR}/${f}`, "utf8");
  const sp = src.indexOf('<script type="text/x-dc"');
  const markup = sp < 0 ? src : src.slice(0, sp);
  const rest = sp < 0 ? "" : src.slice(sp);
  let out = markup.replace(/style="([^"]*)"/g, (m, st: string) => {
    const n = fixStyle(st);
    if (n !== st) radii++;
    return `style="${n}"`;
  });
  out = out.replace(/<svg\b[^>]*>/g, (tag) => {
    const n = fixSvg(tag);
    if (n !== tag) strokes++;
    return n;
  });
  if (out + rest !== src) {
    changed++;
    if (!dry) writeFileSync(`${DIR}/${f}`, out + rest);
  }
}
console.log(`${dry ? "[dry] " : ""}${changed} boards changed · ${radii} radius edits · ${strokes} icon stroke edits`);
