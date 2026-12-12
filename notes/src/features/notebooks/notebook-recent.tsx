import { NoteIcon } from "@passui/icons/note";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { NotebookSection } from "@/features/notebooks/notebook-section";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { formatAge } from "@/lib/format-age";

type Props = { notebook: Notebook; className?: string };

/** The last few notes you opened, so you can jump back to them. */
export function NotebookRecent({ notebook, className }: Props) {
	const { recent, selectedId } = notebook;
	if (recent.length === 0) return null;

	return (
		<NotebookSection id="recents" title="Recents" className={className}>
			<SidebarMenu>
				{recent.map(({ artifact, at }) => (
					<SidebarMenuItem key={artifact.id}>
						<SidebarMenuButton
							className="text-start"
							size="sm"
							isActive={selectedId === artifact.id}
							icon={<NoteIcon className="size-4" />}
							badge={
								<Text
									as="span"
									size="caption2"
									tone="secondary"
									className="shrink-0 whitespace-nowrap"
								>
									{formatAge(at, Date.now())}
								</Text>
							}
							render={
								<button
									type="button"
									data-note-target={artifact.id}
									onClick={() => notebook.select(artifact.id)}
								/>
							}
						>
							<span className="truncate">{artifact.name}</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				))}
			</SidebarMenu>
		</NotebookSection>
	);
}
