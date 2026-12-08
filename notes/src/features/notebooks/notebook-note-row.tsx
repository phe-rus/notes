import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { previewOf } from "@/features/notebooks/note-text";
import type { Artifact } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

const row =
	"group grid min-w-0 gap-0.5 rounded-xl px-3 py-2.5 outline-none hover:bg-fill/70 focus-visible:ring-2 focus-visible:ring-accent/70 aria-[current=page]:bg-accent-soft";

type Props = {
	artifact: Artifact;
	/** The folder it sits in, as the quiet last line. */
	where: string | undefined;
};

/** One note or folder in a list: its name, then time and the start of its text, then where it lives. Flat, with no divider. */
export function NotebookNoteRow({ artifact, where }: Props) {
	const { id, name, kind, text, updatedAt } = artifact;
	const preview = previewOf(text);
	const content = (
		<>
			<Text
				as="span"
				size="subheadline"
				weight="semibold"
				truncate
				className="group-aria-[current=page]:text-accent-text!"
			>
				{name}
			</Text>
			<span className="flex min-w-0 items-baseline gap-2">
				<Text
					as="span"
					size="footnote"
					tone="secondary"
					className="shrink-0 tabular-nums"
				>
					{formatWhen(updatedAt, Date.now())}
				</Text>
				{preview && (
					<Text as="span" size="footnote" tone="secondary" truncate>
						{preview}
					</Text>
				)}
			</span>
			{where && (
				<span className="flex items-center gap-1">
					<FolderIcon className="size-3 fill-accent text-accent" aria-hidden />
					<Text as="span" size="caption" tone="secondary" truncate>
						{where}
					</Text>
				</span>
			)}
		</>
	);

	return kind === "folder" ? (
		<Link to="/folder/$id" params={{ id }} className={row}>
			{content}
		</Link>
	) : (
		<Link to="/note/$id" params={{ id }} className={row}>
			{content}
		</Link>
	);
}
