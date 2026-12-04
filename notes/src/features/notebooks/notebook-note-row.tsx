import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { type Artifact, previewOf } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

const row =
	"grid gap-0.5 rounded-lg px-3 py-2 outline-none hover:bg-fill/70 focus-visible:ring-2 focus-visible:ring-accent/70 aria-[current=page]:bg-fill";

type Props = {
	artifact: Artifact;
	/** The folder it sits in, as the quiet last line. */
	where: string | undefined;
};

/** One note or folder in a list: its name, then time and the start of its text, then where it lives. Flat, with no divider. */
export function NotebookNoteRow({ artifact, where }: Props) {
	const { id, name, kind, body, updatedAt } = artifact;
	const preview = previewOf(body);
	const content = (
		<>
			<Text as="span" size="subheadline" weight="medium" truncate>
				{name}
			</Text>
			<span className="flex items-baseline gap-2">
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
