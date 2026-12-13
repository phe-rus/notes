import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { GROUP } from "@/components/settings/rows";
import { appVersionQuery, SHORTCUTS } from "@/features/settings/about";

export const Route = createFileRoute("/_notes/settings/about")({
	staticData: { title: "About" },
	loader: ({ context }) =>
		context.queryClient.query({ ...appVersionQuery, staleTime: "static" }),
	component: RouteComponent,
});

function RouteComponent() {
	const version = useSuspenseQuery(appVersionQuery);

	return (
		<>
			<div className="flex flex-col items-center gap-1 rounded-2xl bg-paper px-6 py-8 text-center">
				<img src="/mark.svg" alt="" className="mb-2 size-20" />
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
