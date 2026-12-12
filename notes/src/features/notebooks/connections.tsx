import { Button } from "@passui/react/button";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from "@passui/react/popover";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { preferences } from "@/features/settings/preferences";
import { invokeCommand } from "@/lib/platform";
import type { Artifact } from "./notebook";

/**
 * Backlinks as a quiet count beside the page's date, opening a short list: the notes that point here.
 * A sub-note's own parent is not a backlink, and what a note links to is already in its body.
 */
export function NoteBacklinks({ note }: { note: Artifact }) {
	const prefs = useSelector(preferences);
	const result = useQuery({
		queryKey: ["connections", note.id],
		enabled: prefs.backlinks && !note.sensitive,
		queryFn: () =>
			invokeCommand<{ outgoing: Artifact[]; incoming: Artifact[] }>(
				"note_connections",
				{ args: { id: note.id } },
			),
	});
	const incoming = (result.data?.incoming ?? []).filter(
		(a) => a.id !== note.parentId,
	);
	if (!prefs.backlinks || note.sensitive || incoming.length === 0) return null;
	return (
		<Popover>
			<PopoverTrigger
				render={
					<Button
						variant="ghost"
						size="sm"
						className="h-auto! rounded-md! px-1.5! py-0.5!"
					/>
				}
			>
				<Text
					as="span"
					size="caption2"
					tone="secondary"
					className="tabular-nums"
				>
					{incoming.length} {incoming.length === 1 ? "backlink" : "backlinks"}
				</Text>
			</PopoverTrigger>
			<PopoverContent className="grid w-64! gap-0.5 rounded-lg! p-1.5!">
				<PopoverTitle className="sr-only">Backlinks</PopoverTitle>
				<PopoverDescription className="sr-only">
					Notes that link to this one.
				</PopoverDescription>
				{incoming.map((a) => (
					<Link
						key={a.id}
						to="/note/$id"
						params={{ id: a.id }}
						className="truncate rounded-md px-2 py-1 text-callout text-label no-underline hover:bg-fill/40"
					>
						{a.name}
					</Link>
				))}
				<Link
					to="/graph"
					className="mt-1 border-t border-separator/40 px-2 pt-1.5 text-caption text-accent-text no-underline"
				>
					Open graph
				</Link>
			</PopoverContent>
		</Popover>
	);
}

export { ConnectionsGraph } from "./connections-graph";
