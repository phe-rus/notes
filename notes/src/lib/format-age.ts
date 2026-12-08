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

export type AgeGroup = "today" | "week" | "older";

/** Which list section a time falls in: since midnight, the 7 days before, or older. */
export function ageGroup(at: number, now: number): AgeGroup {
	const midnight = new Date(now).setHours(0, 0, 0, 0);
	if (at >= midnight) return "today";
	return at >= midnight - 7 * DAY ? "week" : "older";
}

/** The time as a list shows it: a clock time today, a weekday this week, a date before that. */
export function formatWhen(at: number, now: number) {
	const when = new Date(at);
	const group = ageGroup(at, now);
	if (group === "today") {
		return when.toLocaleTimeString(undefined, {
			hour: "numeric",
			minute: "2-digit",
		});
	}
	if (group === "week") {
		return when.toLocaleDateString(undefined, {
			weekday: "long",
		});
	}
	return when.toLocaleDateString(undefined, {
		year: "2-digit",
		month: "2-digit",
		day: "2-digit",
	});
}
