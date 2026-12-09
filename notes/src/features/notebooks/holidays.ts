import { useEffect, useState, useSyncExternalStore } from "react";

/** Public holidays for one country, worked out on the device by `date-holidays` (loaded the first time it is needed). */
const KEY = "notables:holidays";
const listeners = new Set<() => void>();

/** The region the device says, else Uganda; the Linux webview reports "C" and no region. */
function deviceCountry() {
	try {
		const tag = new Intl.Locale(navigator.language);

		return tag.region ?? tag.maximize().region ?? "UG";
	} catch {
		return "UG";
	}
}

function read(): string | null {
	if (typeof localStorage === "undefined") return null;
	const stored = localStorage.getItem(KEY);

	return stored === null ? deviceCountry() : stored === "none" ? null : stored;
}

export function setHolidayCountry(country: string | null) {
	localStorage.setItem(KEY, country ?? "none");
	for (const listener of listeners) listener();
}

export function useHolidayCountry() {
	return useSyncExternalStore(
		(listener) => {
			listeners.add(listener);

			return () => listeners.delete(listener);
		},
		read,
		() => null,
	);
}

let library: Promise<typeof import("date-holidays").default> | undefined;
const load = () => {
	library ??= import("date-holidays").then((module) => module.default);

	return library;
};
const cache = new Map<string, [string, string][]>();

async function holidaysIn(country: string, year: number) {
	const key = `${country}:${year}`;
	const known = cache.get(key);
	if (known) return known;
	const Holidays = await load();
	const found = (new Holidays(country).getHolidays(year) || [])
		.filter((h) => h.type === "public" || h.type === "bank")
		.map((h): [string, string] => {
			const [y, m, d] = h.date.slice(0, 10).split("-").map(Number);

			// The page keys days as year-month(from 0)-date.
			return [`${y}-${m - 1}-${d}`, h.name];
		});
	cache.set(key, found);

	return found;
}

/** Every country that has rules, by name, for the picker. */
export async function holidayCountries() {
	const Holidays = await load();
	const countries = new Holidays().getCountries("en") ?? {};

	return Object.entries(countries)
		.map(([code, name]) => ({ code, name }))
		.sort((a, b) => a.name.localeCompare(b.name));
}

const NONE = new Map<string, string>();

/** The chosen country's public holidays in these years, by the page's day key. */
export function useHolidays(first: number, last: number) {
	const country = useHolidayCountry();
	const [byDay, setByDay] = useState(NONE);

	useEffect(() => {
		if (!country) {
			setByDay(NONE);

			return;
		}
		let stale = false;
		const years = Array.from(
			{ length: Math.min(12, last - first + 1) },
			(_, i) => first + i,
		);
		Promise.all(years.map((year) => holidaysIn(country, year)))
			.then((all) => {
				if (stale) return;
				const next = new Map<string, string>();
				for (const [day, name] of all.flat()) {
					next.set(day, next.has(day) ? `${next.get(day)}, ${name}` : name);
				}
				setByDay(next);
			})
			.catch(() => !stale && setByDay(NONE));

		return () => {
			stale = true;
		};
	}, [country, first, last]);

	return byDay;
}
