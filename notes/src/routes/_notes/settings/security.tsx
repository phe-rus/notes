import { ItemGroup } from "@passui/react/item";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { Encryption } from "@/components/settings/encryption";
import { GROUP, SwitchRow } from "@/components/settings/rows";
import { preferences, setPreference } from "@/features/settings/preferences";

export const Route = createFileRoute("/_notes/settings/security")({
	staticData: { title: "Security" },
	component: RouteComponent,
});

function RouteComponent() {
	const value = useSelector(preferences);

	return (
		<>
			<ItemGroup size="sm" title="Privacy" className={GROUP}>
				<SwitchRow
					title="Hide sensitive titles"
					description="Lists show “Sensitive note” until it is opened and revealed."
					checked={value.hideSensitiveTitles}
					onChange={(v) => setPreference("hideSensitiveTitles", v)}
				/>
			</ItemGroup>
			<Encryption />
		</>
	);
}
