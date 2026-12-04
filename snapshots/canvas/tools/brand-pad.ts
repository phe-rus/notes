import { writeFileSync } from "node:fs";
const OUT = new URL("../project/", import.meta.url).pathname;
const PINK = "#D16988", ROSE = "#9E3B4F", INK = "#1C1C1E", BG = "#F3EFE6", MUTED = "#6B6458";
const SERIF = "font-family:'Newsreader','New York','Iowan Old Style',Georgia,serif";
const GRAD = "#E07C99,#D16988 55%,#C25876";
const page = (w: number, h: number, title: string, body: string) => `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${title}</title></head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width:${w}px;height:${h}px;box-sizing:border-box;position:relative;isolation:isolate;contain:paint;overflow:hidden;background:${BG};color:${INK};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Segoe UI',Roboto,sans-serif;font-size:17px;line-height:24px">
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
let n = 0;
// A: the pad as an app icon. Paper tile, pink header band, ruled lines, last line is the one being written.
const padTile = (s: number) => { const id = "pt" + n++; return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" style="display:block;flex-shrink:0"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FBF3EE"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E07C99"/><stop offset="1" stop-color="#D16988"/></linearGradient><clipPath id="${id}c"><rect x="2" y="2" width="60" height="60" rx="14"/></clipPath></defs><g clip-path="url(#${id}c)"><rect width="64" height="64" fill="url(#${id})"/><rect width="64" height="17" fill="url(#${id}b)"/><path d="M12 28H52M12 38H52M12 48H34" stroke="#E6D3CC" stroke-width="2.4" stroke-linecap="round"/><path d="M12 48H34" stroke="#D16988" stroke-width="3" stroke-linecap="round"/></g><rect x="2.5" y="2.5" width="59" height="59" rx="13.5" fill="none" stroke="rgba(120,60,50,.14)"/></svg>`; };
// B: the pad bare. The sheet is the logo: pink band, outline and lines, no tile. Works on any ground.
const padBare = (s: number, c = "") => { const id = "pb" + n++; const f = c || `url(#${id})`; return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" style="display:block;flex-shrink:0"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="12" y1="58" x2="52" y2="6"><stop offset="0" stop-color="#C25876"/><stop offset=".45" stop-color="#D16988"/><stop offset="1" stop-color="#F2A65A"/></linearGradient></defs><path d="M17 5H47Q55 5 55 13V51Q55 59 47 59H17Q9 59 9 51V13Q9 5 17 5Z" fill="${f}"/><path d="M17 20H47Q50 20 50 23V51Q50 54 47 54H17Q14 54 14 51V23Q14 20 17 20Z" fill="${c ? "#fff" : "#fff"}" ${c ? 'fill-opacity="0"' : ""}/><path d="M21 31H43M21 40H43M21 49H33" stroke="${f}" stroke-width="3.4" stroke-linecap="round"/></svg>`; };
// C: the pad with the corner turned up (our page-turn), bare.
const padTurn = (s: number) => { const id = "pc" + n++; return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" style="display:block;flex-shrink:0"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="12" y1="58" x2="52" y2="6"><stop offset="0" stop-color="#C25876"/><stop offset=".45" stop-color="#D16988"/><stop offset="1" stop-color="#F2A65A"/></linearGradient></defs><path d="M17 5H47Q55 5 55 13V36L36 59H17Q9 59 9 51V13Q9 5 17 5Z" fill="url(#${id})"/><path d="M55 36L36 59V42Q36 36 42 36Z" fill="url(#${id})" fill-opacity=".55"/><path d="M9 21H55" stroke="#fff" stroke-width="3.4"/><path d="M20 32H44M20 42H29" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>`; };
const word = (s: number, c = INK) => `<span style="font-weight:700;letter-spacing:-.04em;font-size:${s}px;line-height:${s}px;color:${c}">Notables</span>`;
const sizes = (f: (s: number) => string) => `<span style="display:flex;align-items:flex-end;gap:16px">${[64, 40, 24, 16].map(f).join("")}</span>`;
const col = (i: number, name: string, tag: string, line: string, hero: string, f: (s: number) => string, rec: boolean) => `<div style="position:absolute;left:${45 + i * 548}px;top:250px;width:520px;height:700px;box-sizing:border-box;border-radius:28px;corner-shape:squircle;background:#fff;box-shadow:0 0 0 ${rec ? 2 : 1}px ${rec ? PINK : "#E3DCCB"} inset;padding:30px;display:flex;flex-direction:column;align-items:center">
<div style="width:100%"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">${name}</b>${rec ? `<span style="height:24px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;font-size:13px;font-weight:700;background:#FBEFF0;color:${ROSE}">Recommended</span>` : ""}</div><div style="font-size:13px;font-weight:600;color:${ROSE};margin-top:2px">${tag}</div><div style="font-size:15px;line-height:21px;color:${MUTED};margin-top:8px;min-height:63px">${line}</div></div>
<div style="height:240px;display:grid;place-items:center">${hero}</div>
<div style="margin-top:10px">${sizes(f)}</div>
<div style="margin-top:26px;padding-top:22px;border-top:1px solid #EFEBE2;width:100%;display:flex;align-items:center;gap:14px;justify-content:center">${f(48)}${word(36)}</div>
<div style="margin-top:20px;height:64px;width:100%;box-sizing:border-box;border-radius:16px;background:#1F1B19;display:flex;align-items:center;gap:12px;justify-content:center">${f(34)}${word(26, "#fff")}</div></div>`;
const body = `<div style="position:absolute;left:45px;top:56px"><div style="font-size:13px;font-weight:700;letter-spacing:.7px;color:${ROSE}">BRAND · THE NOTEPAD</div><h1 style="${SERIF};margin:6px 0 0;font-size:48px;line-height:54px;font-weight:500;letter-spacing:-1px">A notepad, in our own pink</h1><p style="margin:12px 0 0;font-size:19px;line-height:28px;color:#4A453C;max-width:1200px">What works about Apple's Notes icon is that it is instantly a notepad: paper, a coloured header band, ruled lines. Same idea here, but ours: pink instead of yellow, a pen-pink last line being written, and a bare version with no tile so it also fits the Google-style rule.</p></div>
${col(0, "A · Pad icon", "A tile, like Apple Notes", "Paper tile, pink header, ruled lines, the last line in pink. Best as the iOS and macOS app icon.", padTile(220), padTile, false)}
${col(1, "B · Bare pad", "No tile", "The sheet itself is the logo: a gradient frame around white ruled paper. (It has no separate header band yet; A and C do.) Sits straight on any ground and in a tab.", padBare(220), (s) => padBare(s), true)}
${col(2, "C · Pad with turned corner", "Pad plus the page-turn", "A solid gradient sheet with a white header rule, two lines and the corner turned up: ties the notepad to Books.", padTurn(220), padTurn, false)}
<div style="position:absolute;left:45px;top:974px;font-size:15px;line-height:22px;color:${MUTED};max-width:1600px">A is the only one with a container; use it where the platform insists on a tile. My pick is B. It reads as "notes" at once, needs no tile, and is clearly different from Apple's. The N concepts remain on the comparison board if you prefer a letter.</div>`;
writeFileSync(OUT + "BrandPad.dc.html", page(1706, 1040, "Brand · The notepad direction", body));
console.log("ok");
