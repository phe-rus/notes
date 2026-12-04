import { FileIcon } from "@passui/icons/file";
import { FolderIcon } from "@passui/icons/folder";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@passui/react/item";
import { Link } from "@tanstack/react-router";
import type { Artifact } from "@/features/notebooks/notebook";

type Props = { artifact: Artifact };

/** A note or folder as a row that opens it, for lists that are not the sidebar. */
export function NotebookItem({ artifact }: Props) {
	const { id, name, kind } = artifact;
	const Icon = kind === "folder" ? FolderIcon : FileIcon;

	return (
		<Item
			chevron
			render={
				kind === "folder" ? (
					<Link to="/folder/$id" params={{ id }} />
				) : (
					<Link to="/note/$id" params={{ id }} />
				)
			}
		>
			<ItemMedia>
				<Icon aria-hidden />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{name}</ItemTitle>
			</ItemContent>
		</Item>
	);
}
