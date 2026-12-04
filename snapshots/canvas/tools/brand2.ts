// Notables brand v2: "The N that turns". Two page-stems and a diagonal that is a page mid-turn. One colour, 64 grid.
export const N_STEM_L = "M13 11H16Q19 11 19 14V50Q19 53 16 53H13Q10 53 10 50V14Q10 11 13 11Z";
export const N_STEM_R = "M48 11H51Q54 11 54 14V50Q54 53 51 53H48Q45 53 45 50V14Q45 11 48 11Z";
export const N_TURN = "M15 11H27C32 22 40 40 49 53H37C31 43 23 27 15 11Z";
export const markN = (size: number, color = "#fff", turn = 0.62) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="color:${color};display:block;flex-shrink:0"><path d="${N_TURN}" fill="currentColor" opacity="${turn}"/><path d="${N_STEM_L}" fill="currentColor"/><path d="${N_STEM_R}" fill="currentColor"/></svg>`;
