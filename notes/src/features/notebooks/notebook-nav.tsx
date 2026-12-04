import { InboxIcon } from "@passui/icons/inbox";
import { LibraryIcon } from "@passui/icons/library";
import { NetworkIcon } from "@passui/icons/network";
import { SearchIcon } from "@passui/icons/search";
import { TagsIcon } from "@passui/icons/tags";
import { TrashIcon } from "@passui/icons/trash";
import { cn } from "@passui/react/cn";
import { Link } from "@tanstack/react-router";
import { current, row } from "@/features/notebooks/notebook-styles";

const icon = cn("size-4 shrink-0 max-md:size-6");

type Props = { active: boolean };

/** Ways into the notebook other than the tree: search, inbox, tags, graph, trash and books. */
export function NotebookNav({ active }: Props) {
	return (
		<nav
			aria-label="Notebook"
			className={cn("grid gap-0.5", !active && "max-md:hidden")}
		>
			<Link
				to="/search"
				className={cn(row, "px-2")}
				activeProps={{ className: current }}
			>
				<SearchIcon aria-hidden className={icon} />
				Search
			</Link>
			<Link
				to="/inbox"
				className={cn(row, "px-2")}
				activeProps={{ className: current }}
			>
				<InboxIcon aria-hidden className={icon} />
				Inbox
			</Link>
			<Link
				to="/tags"
				className={cn(row, "px-2")}
				activeProps={{ className: current }}
			>
				<TagsIcon aria-hidden className={icon} />
				Tags
			</Link>
			<Link
				to="/graph"
				className={cn(row, "px-2")}
				activeProps={{ className: current }}
			>
				<NetworkIcon aria-hidden className={icon} />
				Graph
			</Link>
			<Link
				to="/trash"
				className={cn(row, "px-2")}
				activeProps={{ className: current }}
			>
				<TrashIcon aria-hidden className={icon} />
				Trash
			</Link>
			<Link to="/books" className={cn(row, "px-2")}>
				<LibraryIcon aria-hidden className={icon} />
				Books
			</Link>
		</nav>
	);
}
