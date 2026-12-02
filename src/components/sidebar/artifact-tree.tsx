import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FileIcon } from "@passui/icons/file";
import { FolderIcon } from "@passui/icons/folder";
import { cn } from "@passui/react/cn";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@passui/react/collapsible";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import type { ArtifactNode } from "@/utils/artifact-tree";

type ArtifactTreeProps = {
	nodes: ArtifactNode[];
	depth?: number;
};

export function ArtifactTree({ nodes, depth = 0 }: ArtifactTreeProps) {
	return (
		<SidebarMenu>
			{nodes.map(({ id, name, kind, children }) => {
				const isFolder = kind === "folder";

				return (
					<SidebarMenuItem key={id}>
						<Collapsible>
							<div
								className={cn("grid grid-cols-[1.5rem_1fr] items-center")}
								style={{ paddingInlineStart: depth * 12 }}
							>
								{isFolder ? (
									<CollapsibleTrigger
										aria-label={`Toggle ${name}`}
										className={cn(
											"group/chevron grid size-6 place-items-center rounded-md",
											"text-label-secondary hover:bg-fill",
										)}
									>
										<ChevronRightIcon
											className={cn(
												"size-3.5 transition-transform",
												"group-data-[state=open]/chevron:rotate-90",
											)}
										/>
									</CollapsibleTrigger>
								) : (
									<span aria-hidden />
								)}
								<SidebarMenuButton
									className={cn("text-start")}
									render={<button type="button" />}
									icon={isFolder ? <FolderIcon /> : <FileIcon />}
								>
									{name}
								</SidebarMenuButton>
							</div>
							{isFolder && children.length > 0 && (
								<CollapsibleContent>
									<ArtifactTree nodes={children} depth={depth + 1} />
								</CollapsibleContent>
							)}
						</Collapsible>
					</SidebarMenuItem>
				);
			})}
		</SidebarMenu>
	);
}
