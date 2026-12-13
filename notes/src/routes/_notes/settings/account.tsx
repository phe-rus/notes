import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { Input } from "@passui/react/input";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { GROUP } from "@/components/settings/rows";
import { preferences, setPreference } from "@/features/settings/preferences";
import { useProfile } from "@/features/settings/profile";

export const Route = createFileRoute("/_notes/settings/account")({
	staticData: { title: "Account" },
	component: RouteComponent,
});

function RouteComponent() {
	const { displayName } = useSelector(preferences);
	const { initial, name } = useProfile();

	return (
		<>
			<div className="flex flex-col items-center gap-3 rounded-2xl bg-paper px-6 py-7 text-center">
				<span className="flex size-16 items-center justify-center rounded-full bg-accent text-title2 font-semibold text-on-accent">
					{initial}
				</span>
				<div className="flex flex-col items-center gap-0.5">
					<Text as="p" size="title3" weight="semibold">
						{name}
					</Text>
					<Text as="p" size="footnote" tone="secondary">
						On this device · no account
					</Text>
				</div>
			</div>
			<ItemGroup
				size="sm"
				className={GROUP}
				footer="Shown in the sidebar and here. It stays on this device."
			>
				<Item>
					<ItemContent>
						<ItemTitle>
							<label htmlFor="display-name">Name</label>
						</ItemTitle>
					</ItemContent>
					<ItemActions>
						<Input
							id="display-name"
							className="w-48!"
							placeholder="Your name"
							maxLength={40}
							value={displayName}
							onChange={(event) =>
								setPreference("displayName", event.target.value)
							}
						/>
					</ItemActions>
				</Item>
			</ItemGroup>
			<ItemGroup
				size="sm"
				className={GROUP}
				title="Kept on this device"
				footer="An account only comes in when you turn on sync or publish something. Until then nothing leaves this device."
			>
				<Item>
					<ItemContent>
						<ItemTitle>Your notebook</ItemTitle>
						<ItemDescription>
							Sealed, with its key in this device's keychain
						</ItemDescription>
					</ItemContent>
				</Item>
				<Link
					to="/settings/sync"
					search={{ open: true }}
					className="no-underline"
				>
					<Item>
						<ItemContent>
							<ItemTitle>Sync</ItemTitle>
							<ItemDescription>Off</ItemDescription>
						</ItemContent>
						<ItemActions>
							<ChevronRightIcon className="size-4 text-label-tertiary" />
						</ItemActions>
					</Item>
				</Link>
				<Link
					to="/settings/security"
					search={{ open: true }}
					className="no-underline"
				>
					<Item>
						<ItemContent>
							<ItemTitle>Recovery words</ItemTitle>
							<ItemDescription>
								The way back in if this device is lost
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<ChevronRightIcon className="size-4 text-label-tertiary" />
						</ItemActions>
					</Item>
				</Link>
			</ItemGroup>
		</>
	);
}
