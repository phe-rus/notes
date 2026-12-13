import { useEffect } from "react";
export function useImmersive() {
	useEffect(() => {
		const { root, aside } = library();
		const was = root.hasAttribute("data-library-hidden");
		root.setAttribute("data-library-hidden", "");
		aside?.setAttribute("inert", "");
		return () => {
			if (was) return;
			root.removeAttribute("data-library-hidden");
			aside?.removeAttribute("inert");
		};
	}, []);
}

const library = () => ({
	root: document.documentElement,
	aside: document.querySelector('aside[aria-label="Notebook"]'),
});
