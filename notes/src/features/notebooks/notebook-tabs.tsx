import { ClockIcon } from "@passui/icons/clock";
import { FolderIcon } from "@passui/icons/folder";
import { PlusIcon } from "@passui/icons/plus";
import { PublicIcon } from "@passui/icons/public";
import { SettingsIcon } from "@passui/icons/settings";
import { cn } from "@passui/react/cn";
import { TabBar, TabBarAction, TabBarItem } from "@passui/react/tab-bar";
import { useKidMode } from "@/features/settings/kid-mode";

/** On a phone these are the bottom tabs; beside a page every section shows at once. */
export const TABS = [
	{ id: "workspace", label: "Workspace", icon: FolderIcon },
	{ id: "recent", label: "Recent", icon: ClockIcon },
	{ id: "publications", label: "Publications", icon: PublicIcon },
	{ id: "settings", label: "Settings", icon: SettingsIcon },
] as const;

export type TabId = (typeof TABS)[number]["id"];

type Props = {
	tab: TabId;
	onTab: (tab: TabId) => void;
	onCreate: () => void;
};

/** Phone only: the sections as tabs, with the add button beside them. */
export function NotebookTabs({ tab, onTab, onCreate }: Props) {
	const kid = useKidMode();
	// A child gets the notes and what is recent; Publications and Settings are grown-up places.
	const tabs = kid
		? TABS.filter(({ id }) => id === "workspace" || id === "recent")
		: TABS;

	return (
		<div
			className={cn(
				"pointer-events-none fixed inset-x-0 bottom-0 z-200 flex px-3 md:hidden",
				"pb-[max(0.75rem,env(safe-area-inset-bottom))] *:pointer-events-auto",
				"**:data-[slot=tab-bar-root]:w-full **:data-[slot=tab-bar]:grow",
				"**:data-[slot=tab-bar-item]:min-w-0 **:data-[slot=tab-bar-item]:flex-1 **:data-[slot=tab-bar-item]:whitespace-nowrap",
			)}
		>
			<TabBar
				size="sm"
				action={
					<TabBarAction
						icon={<PlusIcon aria-hidden />}
						label="New note"
						onClick={onCreate}
					/>
				}
			>
				{tabs.map(({ id, label, icon: Icon }) => (
					<TabBarItem
						key={id}
						icon={<Icon aria-hidden />}
						label={label}
						active={tab === id}
						onClick={() => onTab(id)}
					/>
				))}
			</TabBar>
		</div>
	);
}
