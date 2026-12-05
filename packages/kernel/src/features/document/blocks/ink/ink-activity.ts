import { useSyncExternalStore } from "react";

let open = 0;
const listeners = new Set<() => void>();

function changed() {
	for (const listener of listeners) listener();
}

/** A handwriting page is open for drawing; call the result when it closes. */
export function holdInkOpen(): () => void {
	open += 1;
	changed();

	return () => {
		open -= 1;
		changed();
	};
}

/** True while any handwriting page is open, so the writing tools can step aside. */
export function useInkOpen(): boolean {
	return useSyncExternalStore(
		(listener) => {
			listeners.add(listener);

			return () => listeners.delete(listener);
		},
		() => open > 0,
	);
}
