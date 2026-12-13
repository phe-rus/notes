import { useLayoutEffect, useRef } from "react";

/** Keep the entire mobile shell aligned with the area visible above the keyboard. */
export function useAppViewport() {
	const frame = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const element = frame.current;
		const viewport = window.visualViewport;
		if (
			!element ||
			!viewport ||
			document.documentElement.hasAttribute("data-desktop")
		)
			return;
		let pending = 0;
		const measure = () => {
			cancelAnimationFrame(pending);
			pending = requestAnimationFrame(() => {
				if (viewport.scale !== 1) return;
				element.style.height = `${viewport.height}px`;
				element.style.top = `${viewport.offsetTop}px`;
				element.toggleAttribute(
					"data-keyboard",
					window.innerHeight - viewport.height > 100,
				);
			});
		};
		measure();
		viewport.addEventListener("resize", measure);
		viewport.addEventListener("scroll", measure);
		window.addEventListener("resize", measure);
		return () => {
			cancelAnimationFrame(pending);
			viewport.removeEventListener("resize", measure);
			viewport.removeEventListener("scroll", measure);
			window.removeEventListener("resize", measure);
		};
	}, []);
	return frame;
}
