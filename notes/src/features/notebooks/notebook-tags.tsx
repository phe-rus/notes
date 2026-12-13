import { TAG_PILL, tagHue } from "@notables/kernel/utils/tag-hue";
import { Badge } from "@passui/react/badge";
import { cn } from "@passui/react/cn";
import { Link } from "@tanstack/react-router";
import { NotebookSection } from "@/features/notebooks/notebook-section";
import type { Notebook } from "@/features/notebooks/notebook-state";

/** Every #tag written in a note, once each, in the order they first appear. */
function tagsIn(lists: string[][]) {
	return [...new Set(lists.flat())];
}

type Props = { notebook: Notebook; className?: string };

/** The tags in use, as pills, after "All Tags": the design's Tags group. */
export function NotebookTags({ notebook, className }: Props) {
	const tags = tagsIn(notebook.artifacts.map((artifact) => artifact.tags));

	return (
		<NotebookSection id="tags" title="Tags" className={className}>
			<ul
				aria-label="Tags"
				className="m-0 flex list-none flex-wrap gap-px p-0 ps-1 md:gap-1"
			>
				<li className="p-0">
					<Link
						to="/search"
						search={{ folder: "all" }}
						className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
					>
						<Badge
							variant="secondary"
							className="h-auto bg-separator! px-1.5! py-[3px]! text-[0.625rem]! font-normal! leading-none max-md:px-3! max-md:py-1.5! max-md:text-subheadline!"
						>
							All Tags
						</Badge>
					</Link>
				</li>
				{tags.map((tag) => (
					<li key={tag} className="p-0">
						<Link
							to="/search"
							search={{ tag: tag.slice(1), folder: "all" }}
							className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
						>
							<Badge
								variant="secondary"
								className={cn(
									TAG_PILL,
									"h-auto px-1.5! py-[3px]! text-[0.625rem]! font-normal! leading-none shadow-none! max-md:px-3! max-md:py-1.5! max-md:text-subheadline!",
								)}
								style={{ "--tag-hue": tagHue(tag) } as React.CSSProperties}
							>
								{tag}
							</Badge>
						</Link>
					</li>
				))}
			</ul>
		</NotebookSection>
	);
}
