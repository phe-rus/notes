import { useSyncExternalStore } from "react";

let on = false;
const listeners = new Set<() => void>();

/** The Pen is switched on or off from the bottom bar; the layer over the note listens. */
export function setPenMode(next: boolean) {
	if (on === next) return;
	on = next;
	for (const listener of listeners) listener();
}

export function usePenMode(): boolean {
	return useSyncExternalStore(
		(listener) => {
			listeners.add(listener);

			return () => listeners.delete(listener);
		},
		() => on,
	);
}
