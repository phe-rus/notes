// Notables depth marks: layered, softly translucent sheets on the notepad. Original compositions, one gradient family.
let n = 0;
const defs = (id: string) => `<defs>
<linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8769A"/><stop offset=".55" stop-color="#D16988"/><stop offset="1" stop-color="#C25876"/></linearGradient>
<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F08E72"/><stop offset="1" stop-color="#E26E78"/></linearGradient>
<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F9CB86"/><stop offset="1" stop-color="#F2A65A"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#FCEFEA"/></linearGradient>
<filter id="${id}s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#7A2540" flood-opacity=".28"/></filter>
</defs>`;
const front = (id: string, y0 = 9) => `<g filter="url(#${id}s)"><rect x="15" y="${y0}" width="34" height="46" rx="7.5" fill="url(#${id}f)"/></g><rect x="15" y="${y0}" width="34" height="46" rx="7.5" fill="url(#${id}g)" opacity=".7"/><path d="M18.5 ${y0 + 15}H45.5V${y0 + 38}Q45.5 ${y0 + 41} 42.5 ${y0 + 41}H21.5Q18.5 ${y0 + 41} 18.5 ${y0 + 38}Z" fill="url(#${id}p)"/><path d="M23 ${y0 + 22}H41M23 ${y0 + 29}H41M23 ${y0 + 36}H32" stroke="#D16988" stroke-width="2.6" stroke-linecap="round"/>`;
const wrap = (s: number, id: string, inner: string) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" style="display:block;flex-shrink:0">${defs(id)}${inner}</svg>`;
// A: three sheets fanned, like pages of a notebook
export const depthA = (s: number) => { const id = "da" + n++; return wrap(s, id, `<g transform="rotate(-13 32 36)"><rect x="15" y="8" width="34" height="46" rx="7.5" fill="url(#${id}b)"/></g><g transform="rotate(-6.5 32 36)"><rect x="15" y="8" width="34" height="46" rx="7.5" fill="url(#${id}m)" opacity=".96"/><rect x="15" y="8" width="34" height="46" rx="7.5" fill="url(#${id}g)" opacity=".45"/></g>${front(id)}`); };
// B: a glass page-turn: the corner folds over, a lighter layer, with one amber sheet behind
export const depthB = (s: number) => { const id = "db" + n++; return wrap(s, id, `<g transform="rotate(7 32 36)"><rect x="15" y="7" width="34" height="46" rx="7.5" fill="url(#${id}b)"/></g><g filter="url(#${id}s)"><path d="M22.5 9H41.5Q49 9 49 16.5V37L33 55H22.5Q15 55 15 47.5V16.5Q15 9 22.5 9Z" fill="url(#${id}f)"/></g><path d="M22.5 9H41.5Q49 9 49 16.5V37L33 55H22.5Q15 55 15 47.5V16.5Q15 9 22.5 9Z" fill="url(#${id}g)" opacity=".7"/><path d="M18.5 24H45.5V35L31 51H21.5Q18.5 51 18.5 48Z" fill="url(#${id}p)"/><path d="M23 31H41M23 38H35M23 45H28" stroke="#D16988" stroke-width="2.6" stroke-linecap="round"/><path d="M49 37L33 55V43Q33 37 39 37Z" fill="#fff" opacity=".42"/><path d="M49 37L33 55V43Q33 37 39 37Z" fill="url(#${id}m)" opacity=".7"/>`); };
// C: pad with a bookmark ribbon (the Books half), coral sheet behind
export const depthC = (s: number) => { const id = "dc" + n++; return wrap(s, id, `<g transform="rotate(-8 32 36)"><rect x="15" y="9" width="34" height="46" rx="7.5" fill="url(#${id}m)"/></g>${front(id, 10)}<g filter="url(#${id}s)"><path d="M38 6H46V27L42 23.5L38 27Z" fill="url(#${id}b)"/></g>`); };
