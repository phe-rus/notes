// Final Notables mark: the notepad, container-free. Gradient header band + frame, white ruled paper, last line shorter.
let n = 0;
export const padFinal = (s: number, mono = "") => {
  const id = "pf" + n++;
  const f = mono || `url(#${id})`;
  const paper = mono ? "none" : "#fff";
  return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" style="display:block;flex-shrink:0"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="10" y1="60" x2="54" y2="4"><stop offset="0" stop-color="#C25876"/><stop offset=".45" stop-color="#D16988"/><stop offset="1" stop-color="#F2A65A"/></linearGradient></defs><path fill-rule="evenodd" d="M17 4H47Q55 4 55 12V52Q55 60 47 60H17Q9 60 9 52V12Q9 4 17 4ZM14 26V52Q14 55 17 55H47Q50 55 50 52V26Z" fill="${f}"/>${mono ? "" : `<path d="M14 26H50V52Q50 55 47 55H17Q14 55 14 52Z" fill="#fff"/>`}<path d="M21 34H43M21 42H43M21 50H33" stroke="${f}" stroke-width="3.2" stroke-linecap="round"/></svg>`;
};
