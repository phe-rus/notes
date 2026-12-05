import { Badge } from "@passui/react/badge";
import { SidebarGroup } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { tagHue } from "@/lib/tag-hue";

const TAG = /(?:^|\s)(#[\p{L}\p{N}_-]+)/gu;

/** Every #tag written in a note, once each, in the order they first appear. */
function tagsIn(texts: string[]) {
	const found = new Set<string>();
	for (const text of texts) {
		for (const match of text.matchAll(TAG)) found.add(match[1]);
	}

	return [...found];
}

type Props = { notebook: Notebook; className?: string };

/** The tags in use, as pills, after "All Tags": the design's Tags group. */
export function NotebookTags({ notebook, className }: Props) {
	const tags = tagsIn(notebook.artifacts.map((artifact) => artifact.text));

	return (
		<SidebarGroup className={className}>
			<Text
				as="h2"
				size="caption"
				tone="secondary"
				weight="medium"
				className="sticky top-0 z-10 bg-(--window) py-1 ps-2"
			>
				Tags
			</Text>
			<ul
				aria-label="Tags"
				className="m-0 flex list-none flex-wrap gap-1 p-0 ps-1"
			>
				<li>
					<Link
						to="/tags"
						className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
					>
						<Badge
							variant="secondary"
							className="h-4 bg-separator! px-1.5! text-caption2! font-normal! leading-none"
						>
							All Tags
						</Badge>
					</Link>
				</li>
				{tags.map((tag) => (
					<li key={tag}>
						<Badge
							variant="secondary"
							className="tag-colored h-4 px-1.5! text-caption2! font-normal! leading-none"
							style={{ "--tag-hue": tagHue(tag) } as React.CSSProperties}
						>
							{tag}
						</Badge>
					</li>
				))}
			</ul>
		</SidebarGroup>
	);
}
