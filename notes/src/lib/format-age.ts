const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A compact age: now, 5m, 2h, 3d, 1w, 1y. */
export function formatAge(at: number, now: number) {
	const age = Math.max(0, now - at);
	if (age < MINUTE) return "now";
	if (age < HOUR) return `${Math.floor(age / MINUTE)}m`;
	if (age < DAY) return `${Math.floor(age / HOUR)}h`;
	if (age < 7 * DAY) return `${Math.floor(age / DAY)}d`;
	if (age < 365 * DAY) return `${Math.floor(age / (7 * DAY))}w`;
	return `${Math.floor(age / (365 * DAY))}y`;
}
