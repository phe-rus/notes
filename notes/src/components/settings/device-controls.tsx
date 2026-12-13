import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useState } from "react";
import { SwitchRow } from "@/components/settings/rows";
import { allowReminders } from "@/features/notebooks/reminders";
import { lockStateQuery } from "@/features/security/lock";
import { switchKidMode } from "@/features/settings/appearance-boot";
import { useKidMode } from "@/features/settings/kid-mode";
import { preferences, setPreference } from "@/features/settings/preferences";
export function RemindersSwitch() {
	const value = useSelector(preferences);
	const [refused, setRefused] = useState(false);

	return (
		<SwitchRow
			title="Reminders"
			description={
				refused
					? "The system did not allow notifications. Allow them for Notables in its settings."
					: "A notification ten minutes before a timed event, and a morning summary. They show while Notables is running."
			}
			checked={value.reminders}
			onChange={async (on) => {
				setRefused(false);
				if (on && !(await allowReminders())) {
					setRefused(true);

					return;
				}
				setPreference("reminders", on);
			}}
		/>
	);
}
export function KidSwitch() {
	const kid = useKidMode();
	const lock = useQuery(lockStateQuery);
	const navigate = useNavigate();
	const locked = Boolean(lock.data?.kind);

	return (
		<SwitchRow
			title="Kid mode"
			description={
				locked
					? "Big type, only notes, drawings, books and the calendar. Leaving needs your code."
					: "Set a passcode or password in Security first, so only a grown-up can leave."
			}
			checked={kid}
			disabled={!locked && !kid}
			onChange={(on) => {
				switchKidMode(on);
				if (on) void navigate({ to: "/" });
			}}
		/>
	);
}
