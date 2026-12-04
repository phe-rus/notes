import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@passui/react/item";
import { Link } from "@tanstack/react-router";
import type { Artifact } from "@/features/notebooks/notebook";

type Props = {
	artifact: Artifact;
	/** A quiet second line, such as the folder a note sits in. */
	description?: string;
};

/** A note or folder as a row that opens it, for lists that are not the sidebar. */
export function NotebookItem({ artifact, description }: Props) {
	const { id, name, kind } = artifact;
	const Icon = kind === "folder" ? FolderIcon : NoteIcon;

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
				{description && <ItemDescription>{description}</ItemDescription>}
			</ItemContent>
		</Item>
	);
}
