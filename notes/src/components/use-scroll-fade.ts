import { type CSSProperties, useCallback, useEffect, useRef } from "react";

/**
 * Soft fades at the edges of a scroll area, only on a side that has more behind
 * it. Put `ref` and `style` on the scrolling element and `onScroll` beside them.
 * The fade is a mask, so it works over any background. The first `h2` in the
 * area is taken to be a sticky title and is left out of the top fade.
 */
export function useScrollFade(size = 20) {
	const ref = useRef<HTMLDivElement>(null);

	const update = useCallback(() => {
		const el = ref.current;
		if (!el) return;
		const top = Math.min(el.scrollTop, size);
		const bottom = Math.min(
			el.scrollHeight - el.clientHeight - el.scrollTop,
			size,
		);
		// A sticky title at the top stays at full strength; only the rows under it fade.
		const head =
			(
				el.querySelector<HTMLElement>("[data-sticky-head]") ??
				el.querySelector("h2")
			)?.offsetHeight ?? 0;
		el.style.setProperty("--fade-head", `${head}px`);
		el.style.setProperty("--fade-top", `${Math.max(top, 0)}px`);
		el.style.setProperty("--fade-bottom", `${Math.max(bottom, 0)}px`);
	}, [size]);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		update();
		// Content changes height as folders open and notes arrive.
		const watch = new ResizeObserver(update);
		watch.observe(el);
		for (const child of el.children) watch.observe(child);
		const mutate = new MutationObserver(update);
		mutate.observe(el, { childList: true, subtree: true });

		return () => {
			watch.disconnect();
			mutate.disconnect();
		};
	}, [update]);

	const style = {
		maskImage:
			"linear-gradient(to bottom, #000 0, #000 var(--fade-head, 0px), transparent var(--fade-head, 0px), #000 calc(var(--fade-head, 0px) + var(--fade-top, 0px)), #000 calc(100% - var(--fade-bottom, 0px)), transparent 100%)",
	} satisfies CSSProperties;

	return {
		ref: ref,
		style: style,
		onScroll: update,
	};
}
