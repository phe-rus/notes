import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Select } from "@passui/react/select";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import {
	KidSwitch,
	RemindersSwitch,
} from "@/components/settings/device-controls";
import { GROUP, SwitchRow } from "@/components/settings/rows";
import { useArtifacts } from "@/features/notebooks/notebook";
import { BUILTIN_TEMPLATES } from "@/features/notebooks/template-picker";
import { preferences, setPreference } from "@/features/settings/preferences";

export const Route = createFileRoute("/_notes/settings/")({
	staticData: { title: "General" },
	component: RouteComponent,
});

function RouteComponent() {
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
