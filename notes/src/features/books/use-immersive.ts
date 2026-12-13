import { useEffect } from "react";
export function useImmersive() {
	useEffect(() => {
		const { root, aside } = library();
		const was = root.hasAttribute("data-library-hidden");
		const wasInert = aside?.hasAttribute("inert");
		root.setAttribute("data-book-reading", "");
		root.setAttribute("data-library-hidden", "");
		aside?.setAttribute("inert", "");
		return () => {
			root.removeAttribute("data-book-reading");
			if (!was) root.removeAttribute("data-library-hidden");
			if (!wasInert) aside?.removeAttribute("inert");
		};
	}, []);
}

const library = () => ({
	root: document.documentElement,
	aside: document.querySelector('aside[aria-label="Notebook"]'),
});
