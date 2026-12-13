import { IconButton } from "@notables/kernel/components/icon-button";
import { LibraryIcon } from "@passui/icons/library";
import { useNavigate, useSearch } from "@tanstack/react-router";

export function BookPageButton({ id }: { id: string }) {
	const navigate = useNavigate();
	const open = useSearch({ strict: false }).book === true;

	return (
		<IconButton
			label={open ? "Show notes" : "Book page"}
			onClick={() =>
				void navigate({
					to: "/$id",
					params: { id },
					search: open ? {} : { book: true },
				})
			}
		>
			<LibraryIcon />
		</IconButton>
	);
}
