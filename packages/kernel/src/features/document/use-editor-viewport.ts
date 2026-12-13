import { useEffect, useRef } from "react";

/** Keep the editor's scroll area and tools inside the area above a mobile keyboard. */
export function useEditorViewport() {
	const frame = useRef<HTMLElement>(null);
	useEffect(() => {
		const viewport = window.visualViewport;
		const element = frame.current;
		if (!viewport || !element) return;
		let pending = 0;
		const measure = () => {
			cancelAnimationFrame(pending);
			pending = requestAnimationFrame(() => {
				if (
					!matchMedia("(max-width: 767px), (pointer: coarse)").matches ||
					viewport.scale !== 1
				) {
					element.style.removeProperty("max-height");
					return;
				}
				const available =
					viewport.offsetTop +
					viewport.height -
					element.getBoundingClientRect().top;
				element.style.maxHeight = `${Math.max(0, available)}px`;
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
