import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 767px)";

function subscribe(onChange: () => void) {
	const list = matchMedia(QUERY);
	list.addEventListener("change", onChange);
	return () => list.removeEventListener("change", onChange);
}

/**
 * True at phone width. Read synchronously from the first render, so a screen
 * that draws one layout per size never draws the wrong one for a frame.
 */
export function usePhone() {
	return useSyncExternalStore(
		subscribe,
		() => matchMedia(QUERY).matches,
		() => false,
	);
}
