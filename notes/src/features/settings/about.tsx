import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { GROUP } from "./rows";

const SHORTCUTS: Array<[string, string]> = [
	["New note", "Ctrl N"],
	["Search", "Ctrl K"],
	["Hide or show the library", "Ctrl B"],
	["Find in the open note", "Ctrl F"],
	["Print the open note", "Ctrl P"],
	["Commands inside a note", "/"],
];

async function appVersion() {
	try {
		const { getVersion } = await import("@tauri-apps/api/app");

		return await getVersion();
	} catch {
		return null;
	}
}

/** About: what this app is, its version, where your notes live, and the keys. */
export function About() {
	const version = useQuery({
		queryKey: ["app-version"],
		queryFn: appVersion,
		staleTime: Number.POSITIVE_INFINITY,
	});

	return (
		<>
			<div className="flex flex-col items-center gap-1 rounded-2xl bg-paper px-6 py-8 text-center">
				<span className="mb-2 flex size-16 items-center justify-center rounded-2xl bg-accent text-title2 font-semibold text-on-accent">
					N
				</span>
				<Text as="p" size="title3" weight="semibold">
					Notables
				</Text>
				<Text tone="secondary" size="footnote">
					{version.data
						? `Version ${version.data}`
						: "A notebook that stays yours"}
				</Text>
			</div>
			<ItemGroup
				size="sm"
				title="Your notes"
				className={GROUP}
				footer="Your notebook is a sealed folder on this device, with a readable copy of each note beside it. Nothing leaves this device unless you turn sync on."
			>
				<Item>
					<ItemContent>
						<ItemTitle>Where they live</ItemTitle>
						<ItemDescription>Notables folder in your Documents</ItemDescription>
					</ItemContent>
				</Item>
				<Item>
					<ItemContent>
						<ItemTitle>Account</ItemTitle>
						<ItemDescription>
							None needed. An account is only for sync and publishing.
						</ItemDescription>
					</ItemContent>
				</Item>
			</ItemGroup>
			<ItemGroup size="sm" title="Keyboard" className={GROUP}>
				{SHORTCUTS.map(([label, keys]) => (
					<Item key={label}>
						<ItemContent>
							<ItemTitle>{label}</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Text tone="secondary" size="footnote">
								{keys}
							</Text>
						</ItemActions>
					</Item>
				))}
			</ItemGroup>
		</>
	);
}
