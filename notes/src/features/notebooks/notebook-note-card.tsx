import { CheckIcon } from "@passui/icons/check";
import { FolderIcon } from "@passui/icons/folder";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { type Artifact, previewLines } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

type Props = {
	artifact: Artifact;
	/** The folder it sits in. */
	where: string | undefined;
};

/** One note in the gallery: a small page showing its start, then its name, time and folder. */
export function NotebookNoteCard({ artifact, where }: Props) {
	const { id, name, text, updatedAt } = artifact;

	return (
		<Link
			to="/note/$id"
			params={{ id }}
			className="group grid min-w-0 justify-items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
		>
			<div
				aria-hidden
				className="squircle h-33 w-full overflow-hidden bg-surface px-3 pt-3 font-serif text-caption2 leading-snug text-label-secondary shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)] transition-shadow [--squircle-radius:0.625rem] group-hover:shadow-[inset_0_0_0_1px_var(--color-accent)]"
			>
				<span className="mb-1 block truncate font-semibold text-ink">
					{name}
				</span>
				<ul className="grid gap-0.5 [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]">
					{previewLines(text).map((line, index) => (
						<li
							key={index}
							className={cn(
								"flex min-w-0 items-start gap-1.5",
								line.kind === "heading" && "mt-0.5 font-semibold text-ink",
								line.kind === "check" &&
									line.done &&
									"text-label-tertiary line-through",
							)}
						>
							{line.kind === "check" && (
								<span
									className={cn(
										"mt-px grid size-2.5 shrink-0 place-items-center rounded-full border",
										line.done
											? "border-accent bg-accent text-white"
											: "border-label-tertiary",
									)}
								>
									{line.done && <CheckIcon className="size-2" />}
								</span>
							)}
							{line.kind === "bullet" && !line.amount && (
								<span className="mt-1 size-1 shrink-0 rounded-full bg-label-tertiary" />
							)}
							<span
								className={cn(
									"truncate",
									line.kind === "heading" && "font-semibold",
								)}
							>
								{line.text}
							</span>
							{line.amount && (
								<span className="ms-auto shrink-0 ps-2 tabular-nums text-ink">
									{line.amount}
								</span>
							)}
						</li>
					))}
				</ul>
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
