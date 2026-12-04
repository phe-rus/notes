// Notables mark, Google-style and container-free. Three round-ended strokes; the diagonal passes in front of the stems
// with a true transparent gap (mask), so it works on any ground and needs no tile.
export const GSTOPS = [["#C25876", 0], ["#D16988", 0.3], ["#E8765F", 0.65], ["#F2A65A", 1]] as [string, number][];
let n = 0;
export const markG = (size: number, mono = "") => {
  const id = `ng${n++}`;
  const fill = mono || `url(#${id}g)`;
  const sw = `stroke-width="10" stroke-linecap="round" fill="none"`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:block;flex-shrink:0"><defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="10" y1="52" x2="54" y2="12">${GSTOPS.map(([c, o]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/><path d="M15 17L49 47" stroke="#000" stroke-width="15.5" stroke-linecap="round" fill="none"/></mask></defs><g mask="url(#${id}m)"><path d="M15 17V47" stroke="${fill}" ${sw}/><path d="M49 17V47" stroke="${fill}" ${sw}/></g><path d="M15 17L49 47" stroke="${fill}" ${sw}/></svg>`;
};
