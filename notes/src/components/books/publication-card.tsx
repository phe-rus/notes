import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@passui/react/context-menu";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { publicationSourceName, useLibrary } from "@/features/books/library";
import {
	type PublicationShelf,
	usePublicationShelfMutation,
} from "@/features/books/publication-shelves";
import { PublicationCover } from "./publication-cover";

/** The accepted Library card, bound directly to a sealed publication. */
export function PublicationCard({
	item,
	from,
}: {
	item: PublicationShelf;
	from?: string;
}) {
	const { entry } = item;
	const { data: library } = useLibrary();
	const sourceName = publicationSourceName(entry, library.sources);
	const change = usePublicationShelfMutation(entry.id);
	return (
		<ContextMenu>
			<ContextMenuTrigger
				render={
					<Link
						to="/books/book/$id"
						params={{ id: entry.id }}
						search={{ from }}
						className="publication-card group grid min-w-0 content-start gap-2 no-underline"
					/>
				}
			>
				<PublicationCover entry={entry} />
				<div className="grid min-w-0 gap-0.5">
					<Text
						size="subheadline"
						weight="semibold"
						className="line-clamp-2! h-10 leading-5! max-md:text-footnote! md:h-auto md:truncate"
					>
						{entry.title}
					</Text>
					{entry.author && (
						<Text
							size="footnote"
							tone="secondary"
							truncate
							className="max-md:text-caption!"
						>
							{entry.author}
						</Text>
					)}
				</div>
				<div className="h-1 overflow-hidden rounded-full bg-fill">
					<div
						className={item.finished ? "h-full bg-success" : "h-full bg-accent"}
						style={{ width: `${item.finished ? 100 : item.percent}%` }}
					/>
				</div>
				<Text size="caption" tone="secondary" truncate title={sourceName}>
					{item.finished
						? "Finished"
						: item.chapter
							? `${item.percent}% · ${item.chapter}`
							: "Not started"}{" "}
					· {sourceName}
				</Text>
			</ContextMenuTrigger>
			<ContextMenuContent>
				<ContextMenuItem
					disabled={change.isPending}
					onSelect={() => change.mutate({ liked: !item.liked })}
				>
					{item.liked ? "Remove from Saved" : "Save book"}
				</ContextMenuItem>
				<ContextMenuItem
					disabled={change.isPending || entry.chapters.length === 0}
					onSelect={() =>
						change.mutate({
							finished: item.finished ? [] : entry.chapters.map((c) => c.id),
						})
					}
				>
					{item.finished ? "Mark as unfinished" : "Mark as finished"}
				</ContextMenuItem>
			</ContextMenuContent>
		</ContextMenu>
	);
}
