import { IconButton } from "@notables/kernel/components/icon-button";
import { HeartIcon } from "@passui/icons/heart";
import { ShareIcon } from "@passui/icons/share";
import { cn } from "@passui/react/cn";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
	permissionsQueryOptions,
	publicationQueryOptions,
} from "@/features/books/library";
import { useReadingState } from "@/features/books/reading-state";
import { shareBook } from "@/features/books/share";

/** Like and Share, in the header where a note keeps its own actions. */
export function BookActions({
	id,
	title,
	large = false,
}: {
	id: string;
	title: string;
	/** The round buttons beside Read and Listen, bigger than the header's. */
	large?: boolean;
}) {
	const size = large
		? "size-8! rounded-full border border-separator bg-transparent!"
		: "size-7! rounded-full bg-fill!";
	const { state, save } = useReadingState(id);
	const { data: entry } = useSuspenseQuery(publicationQueryOptions(id));
	const { data: permissions } = useSuspenseQuery(
		permissionsQueryOptions(entry),
	);
	const liked = state?.liked === true;
	return (
		<span className="flex items-center gap-1">
			<IconButton
				label={liked ? "Remove from Saved" : "Save book"}
				aria-pressed={liked}
				className={size}
				onClick={() => save({ liked: !liked })}
			>
				<HeartIcon className={cn(liked && "fill-accent text-accent")} />
			</IconButton>
			<IconButton
				label="Share a link"
				disabled={!permissions.shareLink}
				className={size}
				onClick={() => void shareBook(id, title)}
			>
				<ShareIcon />
			</IconButton>
		</span>
	);
}
