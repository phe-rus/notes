import { useEffect, useRef, useState } from "react";

const THRESHOLD = 64;
/** Start only at the page's top; horizontal shelf swipes stay horizontal. */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
	const ref = useRef<HTMLElement>(null);
	const latest = useRef(refresh);
	const busy = useRef(false);
	const [pull, setPull] = useState(0);
	const [refreshing, setRefreshing] = useState(false);
	useEffect(() => {
		latest.current = refresh;
	}, [refresh]);
	useEffect(() => {
		const host = ref.current;
		if (!host) return;
		let start: { x: number; y: number } | null = null;
		let distance = 0;
		const atTop = () => {
			for (
				let node: HTMLElement | null = host;
				node;
				node = node.parentElement
			) {
				if (node.scrollTop > 0) return false;
			}
			return true;
		};
		const reset = () => {
			start = null;
			distance = 0;
			setPull(0);
		};
		const begin = (event: TouchEvent) => {
			if (busy.current || event.touches.length !== 1 || !atTop()) return;
			start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
		};
		const move = (event: TouchEvent) => {
			if (!start) return;
			if (event.touches.length !== 1 || !atTop()) {
				reset();
				return;
			}
			const dy = event.touches[0].clientY - start.y;
			const dx = Math.abs(event.touches[0].clientX - start.x);
			if (dx > 8 && dx > Math.abs(dy)) {
				reset();
				return;
			}
			if (dy <= 0) {
				reset();
				return;
			}
			if (dy < 8 || dy < dx * 1.3) return;
			if (event.cancelable) event.preventDefault();
			distance = Math.min(88, dy * 0.45);
			setPull(distance);
		};
		const end = () => {
			const ready = distance >= THRESHOLD;
			reset();
			if (!ready || busy.current) return;
			busy.current = true;
			setRefreshing(true);
			void latest
				.current()
				.catch(() => {})
				.finally(() => {
					busy.current = false;
					setRefreshing(false);
				});
		};
		host.addEventListener("touchstart", begin, { passive: true });
		host.addEventListener("touchmove", move, { passive: false });
		host.addEventListener("touchend", end);
		host.addEventListener("touchcancel", reset);
		return () => {
			host.removeEventListener("touchstart", begin);
			host.removeEventListener("touchmove", move);
			host.removeEventListener("touchend", end);
			host.removeEventListener("touchcancel", reset);
		};
	}, []);
	return { ref, pull, refreshing, ready: pull >= THRESHOLD };
}
