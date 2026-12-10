import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useRef } from "react";
import { upcomingOf } from "@/features/notebooks/dates";
import type { Artifact } from "@/features/notebooks/notebook";

/** Where the reminders already shown are remembered, so a restart does not repeat them. */
const SHOWN_KEY = "notables-reminders-shown";
/** A timed event reminds this long before it starts. */
const LEAD = 10 * 60_000;
/** Things with a day but no time are gathered into one reminder at this hour. */
const MORNING = 9;
const CHECK_EVERY = 30_000;

type Shown = { day: string; keys: string[] };

const readShown = (today: string): Shown => {
	try {
		const saved = JSON.parse(
			localStorage.getItem(SHOWN_KEY) ?? "null",
		) as Shown;
		if (saved?.day === today && Array.isArray(saved.keys)) return saved;
	} catch {
		/* Start the day afresh. */
	}

	return { day: today, keys: [] };
};

async function notify(title: string, body: string) {
	await invoke("plugin:notification|notify", { options: { title, body } });
}

/** Asks the system once; true when notifications may be shown. */
export async function allowReminders() {
	if (!isTauri()) return false;
	try {
		if (await invoke<boolean>("plugin:notification|is_permission_granted"))
			return true;

		return (
			(await invoke<string>("plugin:notification|request_permission")) ===
			"granted"
		);
	} catch {
		return false;
	}
}

/**
 * While the app is running, shows a system notification ten minutes before each timed
 * event, and one morning summary of what is due today with no time. Each shows once.
 */
export function useReminders(artifacts: Artifact[], on: boolean) {
	const latest = useRef(artifacts);
	latest.current = artifacts;
	useEffect(() => {
		if (!on || !isTauri()) return;
		const check = () => {
			const now = Date.now();
			const clock = new Date(now);
			const today = clock.toDateString();
			const shown = readShown(today);
			const fresh: string[] = [];
			const { today: due } = upcomingOf(latest.current, now);
			for (const event of due) {
				if (!event.time) continue;
				const [h, m] = event.time.split(":").map(Number);
				const at = new Date(event.day).setHours(h, m, 0, 0);
				const key = `${event.key}@${event.time}`;
				if (now >= at - LEAD && now < at && !shown.keys.includes(key)) {
					fresh.push(key);
					void notify(event.label, `${event.time} · ${event.noteName}`);
				}
			}
			const loose = due.filter((event) => !event.time);
			const key = "morning";
			if (
				loose.length &&
				clock.getHours() >= MORNING &&
				!shown.keys.includes(key)
			) {
				fresh.push(key);
				void notify(
					`${loose.length} ${loose.length === 1 ? "thing" : "things"} today`,
					loose
						.slice(0, 3)
						.map((event) => event.label)
						.join("\n"),
				);
			}
			if (fresh.length)
				localStorage.setItem(
					SHOWN_KEY,
					JSON.stringify({ day: today, keys: [...shown.keys, ...fresh] }),
				);
		};
		check();
		const timer = setInterval(check, CHECK_EVERY);

		return () => clearInterval(timer);
	}, [on]);
}
