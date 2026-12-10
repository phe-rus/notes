import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Select } from "@passui/react/select";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useState } from "react";
import { useArtifacts } from "@/features/notebooks/notebook";
import { allowReminders } from "@/features/notebooks/reminders";
import { BUILTIN_TEMPLATES } from "@/features/notebooks/template-picker";
import { lockStateQuery } from "@/features/security/lock";
import { switchKidMode } from "./appearance-boot";
import { useKidMode } from "./kid-mode";
import { preferences, setPreference } from "./preferences";
import { GROUP, SwitchRow } from "./rows";

export function General() {
	return <NotebookDefaults />;
}

function NotebookDefaults() {
	const value = useSelector(preferences);
	const { artifacts } = useArtifacts();

	return (
		<>
			<ItemGroup size="sm" title="Notes" className={GROUP}>
				<Item>
					<ItemContent>
						<ItemTitle>New notes start with</ItemTitle>
					</ItemContent>
					<ItemActions>
						<Select
							aria-label="Default template"
							value={value.defaultTemplate}
							onValueChange={(v) =>
								setPreference("defaultTemplate", v ?? "builtin:blank")
							}
							items={[
								...BUILTIN_TEMPLATES,
								...artifacts
									.filter((a) => a.isTemplate && !a.sensitive)
									.map((a) => ({ value: a.id, label: a.name })),
							]}
						/>
					</ItemActions>
				</Item>
				<SwitchRow
					title="Connected notes"
					description="Show the notes that link here below the editor."
					checked={value.backlinks}
					onChange={(v) => setPreference("backlinks", v)}
				/>
			</ItemGroup>

			<ItemGroup
				size="sm"
				title="Search"
				className={GROUP}
				footer="Filters can still be changed for each search."
			>
				<Item>
					<ItemContent>
						<ItemTitle>Search in</ItemTitle>
					</ItemContent>
					<ItemActions>
						<Select
							aria-label="Default search folder"
							value={value.searchFolder}
							onValueChange={(v) => setPreference("searchFolder", v ?? "all")}
							items={[
								{ value: "all", label: "All folders" },
								...artifacts
									.filter((a) => a.kind === "folder" && a.id !== "all")
									.map((a) => ({ value: a.id, label: a.name })),
							]}
						/>
					</ItemActions>
				</Item>
				<SwitchRow
					title="Recent first"
					description="Show recently edited results at the top."
					checked={value.searchRecent}
					onChange={(v) => setPreference("searchRecent", v)}
				/>
			</ItemGroup>

			<ItemGroup
				size="sm"
				title="This device"
				className={GROUP}
				footer="These choices are saved on this device only."
			>
				<RemindersSwitch />
				<KidSwitch />
			</ItemGroup>
		</>
	);
}

/** Asks the system for permission when turned on; stays off if it is refused. */
function RemindersSwitch() {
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

/** Kid mode needs a passcode or password, since that is what lets a grown-up back out. */
function KidSwitch() {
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
