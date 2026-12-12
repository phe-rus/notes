import { IconButton } from "@notables/kernel/components/icon-button";
import { LibraryIcon } from "@passui/icons/library";
import { NetworkIcon } from "@passui/icons/network";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { setGraphFilters } from "./graph-filters";

/** Switches a book folder between its notes and its book page (cover, manuscript, publishing). */
export function BookPageButton({ id }: { id: string }) {
	const navigate = useNavigate();
	const open = useSearch({ strict: false }).book === true;

	return (
		<IconButton
			label={open ? "Show notes" : "Book page"}
			onClick={() =>
				void navigate({
					to: "/folder/$id",
					params: { id },
					search: open ? {} : { book: true },
				})
			}
		>
			<LibraryIcon />
		</IconButton>
	);
}

/** Opens the graph of one folder or book: its notes as dots, joined by what holds and links them. */
export function MindMapButton({ id }: { id: string }) {
	const navigate = useNavigate();

	return (
		<IconButton
			label="Mind map"
			onClick={() => {
				setGraphFilters({ folder: id, query: "", tag: "" });
				void navigate({ to: "/graph" });
			}}
		>
			<NetworkIcon />
		</IconButton>
	);
}
