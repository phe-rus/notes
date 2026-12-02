import { cn } from "@passui/react/cn";
import {
	Sidebar,
	SidebarGroup,
	SidebarGroupLabel,
} from "@passui/react/sidebar";
import type { PropsWithChildren } from "react";
import { useArtifacts } from "@/hooks/artifacts";
import { buildArtifactTree } from "@/utils/artifact-tree";
import { ArtifactTree } from "./artifact-tree";

export function SidebarProvider({ children }: PropsWithChildren) {
	const { artifacts } = useArtifacts();

	return (
		<div className={cn("flex h-screen bg-background")}>
			<aside className={cn("flex w-64 shrink-0 flex-col p-3 select-none")}>
				<Sidebar aria-label="Notebook">
					<SidebarGroup>
						<SidebarGroupLabel>Artifacts</SidebarGroupLabel>
						<ArtifactTree nodes={buildArtifactTree(artifacts)} />
					</SidebarGroup>
				</Sidebar>
			</aside>
			<main className={cn("m-1.5 flex-1 rounded-md bg-elevated shadow-sm")}>
				{children}
			</main>
		</div>
	);
}
