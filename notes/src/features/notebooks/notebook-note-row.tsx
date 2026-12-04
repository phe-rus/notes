import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import type { Artifact } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

type Props = {
	note: Artifact;
	/** The folder it sits in, as the quiet second line. */
	where: string | undefined;
};

/** One note in the list pane: its name and time, and where it lives. Flat, with no divider. */
export function NotebookNoteRow({ note, where }: Props) {
	return (
		<Link
			to="/note/$id"
			params={{ id: note.id }}
			className="grid gap-0.5 rounded-lg px-3 py-2 outline-none hover:bg-fill/70 focus-visible:ring-2 focus-visible:ring-accent/70 aria-[current=page]:bg-fill"
		>
			<span className="flex items-baseline justify-between gap-2">
				<Text as="span" size="subheadline" weight="medium" truncate>
					{note.name}
				</Text>
				<Text as="span" size="caption" tone="secondary" className="shrink-0">
					{formatWhen(note.updatedAt, Date.now())}
				</Text>
			</span>
			{where && (
				<Text as="span" size="footnote" tone="secondary" truncate>
					{where}
				</Text>
			)}
		</Link>
	);
}
