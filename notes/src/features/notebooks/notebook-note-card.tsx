import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { type Artifact, previewOf } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

type Props = {
	artifact: Artifact;
	/** The folder it sits in. */
	where: string | undefined;
};

/** One note in the gallery: a small page showing its start, then its name, time and folder. */
export function NotebookNoteCard({ artifact, where }: Props) {
	const { id, name, body, updatedAt } = artifact;

	return (
		<Link
			to="/note/$id"
			params={{ id }}
			className="group grid min-w-0 justify-items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
		>
			<div
				aria-hidden
				className="squircle aspect-[13/10] w-full overflow-hidden bg-surface px-3 pt-3 font-serif text-caption2 leading-snug text-label-secondary shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)] transition-shadow [--squircle-radius:0.625rem] group-hover:shadow-[inset_0_0_0_1px_var(--color-accent)]"
			>
				<span className="mb-1 block truncate font-semibold text-ink">
					{name}
				</span>
				<span className="line-clamp-3">{previewOf(body)}</span>
			</div>
			<Text
				as="span"
				size="footnote"
				weight="medium"
				truncate
				className="mt-1 max-w-full"
			>
				{name}
			</Text>
			<Text as="span" size="caption" tone="secondary">
				{formatWhen(updatedAt, Date.now())}
			</Text>
			{where && (
				<span className="flex max-w-full items-center gap-1">
					<FolderIcon
						className="size-3 shrink-0 fill-accent text-accent"
						aria-hidden
					/>
					<Text as="span" size="caption" tone="secondary" truncate>
						{where}
					</Text>
				</span>
			)}
		</Link>
	);
}
