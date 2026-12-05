/**
 * Motion for surfaces that appear (spec 0006). The numbers are PassUI's own
 * tokens, read from the page so a change to the theme changes this too.
 */
function token(name: string): string {
	return getComputedStyle(document.documentElement)
		.getPropertyValue(name)
		.trim();
}

function seconds(name: string, fallback: number): number {
	const value = Number.parseFloat(token(name));

	return Number.isFinite(value) ? value / 1000 : fallback;
}

function curve(name: string): [number, number, number, number] {
	const match = token(name).match(/cubic-bezier\(([^)]+)\)/);
	const points = match?.[1]?.split(",").map(Number);

	return points?.length === 4 && points.every(Number.isFinite)
		? (points as [number, number, number, number])
		: [0.2, 0.8, 0.2, 1];
}

/** A surface arrives from the side of its anchor and leaves a little faster. */
export function surfaceMotion(from: "above" | "below") {
	const ease = curve("--ease-standard");
	const y = from === "above" ? -6 : 6;

	return {
		initial: { opacity: 0, y, scale: 0.97 },
		animate: {
			opacity: 1,
			y: 0,
			scale: 1,
			transition: { duration: seconds("--duration-fast", 0.2), ease },
		},
		exit: {
			opacity: 0,
			y,
			scale: 0.97,
			transition: { duration: seconds("--duration-instant", 0.1), ease },
		},
	};
}

/** A row that opens inside a surface: height and fade, at the block pace. */
export function rowMotion() {
	const ease = curve("--ease-standard");
	const duration = seconds("--duration-fast", 0.2);

	return {
		initial: { height: 0, opacity: 0 },
		animate: { height: "auto", opacity: 1, transition: { duration, ease } },
		exit: { height: 0, opacity: 0, transition: { duration, ease } },
	};
}
