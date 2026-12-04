// The Notables mark ("the turning page"), drawn once on a 64 grid. One colour (currentColor), knock-outs via mask,
// so it works on pink, paper, ink or a photo. Used by the site generator and the logo boards.
export const PAGE = "M21 10H43Q48 10 48 15V33C42 39 35.5 46 31 54H21Q16 54 16 49V15Q16 10 21 10Z";
export const FLAP = "M48 33C41 31.8 32 33.6 27.5 38.5C27 44 28.5 49.5 31 54C35.5 46 42 39 48 33Z";
export const LINES = "M23 22H41M23 30H34";
export const markSvg = (size: number, color = "#fff", flapOpacity = 0.6) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="color:${color};display:block;flex-shrink:0"><defs><mask id="ntb-turn" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/><path d="${FLAP}" fill="#000" stroke="#000" stroke-width="3.6" stroke-linejoin="round"/><path d="${LINES}" stroke="#000" stroke-width="3.4" stroke-linecap="round"/></mask></defs><path d="${PAGE}" fill="currentColor" mask="url(#ntb-turn)"/><path d="${FLAP}" fill="currentColor" opacity="${flapOpacity}" stroke="currentColor" stroke-opacity="${flapOpacity}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
