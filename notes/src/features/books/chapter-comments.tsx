import { IconButton } from "@notables/kernel/components/icon-button";
import { BubbleIcon } from "@passui/icons/bubble";
import { HeartIcon } from "@passui/icons/heart";
import { SendIcon } from "@passui/icons/send";
import { TrashIcon } from "@passui/icons/trash";
import { Avatar, AvatarFallback } from "@passui/react/avatar";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useState } from "react";
import { useChapterSocial } from "./chapter-social";

const ago = (at: number) => {
	const m = Math.round((Date.now() - at) / 60000);
	if (m < 1) return "now";
	if (m < 60) return `${m} min`;
	const h = Math.round(m / 60);
	if (h < 24) return `${h} h`;
	return new Date(at).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
	});
};

/** The chapter you are on: a like for the chapter, what readers said, and a place to say something. */
export function ChapterComments({
	bookId,
	chapterId,
	chapterName,
}: {
	bookId: string;
	chapterId: string;
	chapterName: string;
}) {
	const { liked, comments, toggleLike, add, likeComment, remove } =
		useChapterSocial(bookId, chapterId);
	const [text, setText] = useState("");
	const send = () => {
		const value = text.trim();
		if (!value) return;
		add(value);
		setText("");
	};
	return (
		<div className="flex min-h-0 grow flex-col">
			<div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
				<div className="grid min-w-0">
					<Text size="caption" tone="secondary">
						Now reading
					</Text>
					<span className="truncate font-serif text-lg leading-tight">
						{chapterName}
					</span>
				</div>
				<IconButton
					label={liked ? "Unlike chapter" : "Like chapter"}
					aria-pressed={liked}
					className="size-8! rounded-full border border-separator bg-transparent!"
					onClick={toggleLike}
				>
					<HeartIcon className={cn(liked && "fill-accent text-accent")} />
				</IconButton>
			</div>
			<div className="min-h-0 grow overflow-y-auto px-4 pb-3">
				{comments.length === 0 ? (
					<div className="grid justify-items-center gap-2 px-6 py-12 text-center">
						<BubbleIcon className="size-7 text-label-tertiary" />
						<Text size="footnote" tone="secondary">
							No comments on this chapter yet. Say what you thought.
						</Text>
					</div>
				) : (
					<ul className="m-0 grid list-none gap-4 p-0 pt-2">
						{comments.map((c) => (
							<li key={c.id} className="flex gap-2.5">
								<Avatar className="size-7 shrink-0">
									<AvatarFallback>Y</AvatarFallback>
								</Avatar>
								<div className="grid min-w-0 flex-1 gap-1">
									<div className="flex items-baseline gap-2">
										<Text size="footnote" weight="semibold">
											You
										</Text>
										<Text size="caption" tone="secondary">
											{ago(c.at)}
										</Text>
									</div>
									<Text size="subheadline" className="whitespace-pre-wrap">
										{c.text}
									</Text>
									<div className="flex items-center gap-1">
										<IconButton
											label={c.liked ? "Unlike" : "Like"}
											aria-pressed={c.liked}
											className="size-6! rounded-full"
											onClick={() => likeComment(c.id)}
										>
											<HeartIcon
												className={cn(
													"size-3.5",
													c.liked && "fill-accent text-accent",
												)}
											/>
										</IconButton>
										<IconButton
											label="Delete comment"
											className="size-6! rounded-full"
											onClick={() => remove(c.id)}
										>
											<TrashIcon className="size-3.5" />
										</IconButton>
									</div>
								</div>
							</li>
						))}
					</ul>
				)}
			</div>
			<form
				className="flex items-end gap-2 border-t border-separator p-3"
				onSubmit={(event) => {
					event.preventDefault();
					send();
				}}
			>
				<Textarea
					size="sm"
					rows={1}
					value={text}
					placeholder="Add a comment"
					className="h-9! min-h-0! grow resize-none py-1.5!"
					onChange={(event) => setText(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === "Enter" && !event.shiftKey) {
							event.preventDefault();
							send();
						}
					}}
				/>
				<IconButton
					label="Send"
					type="submit"
					disabled={!text.trim()}
					className="size-9! rounded-full bg-accent! text-white!"
				>
					<SendIcon />
				</IconButton>
			</form>
		</div>
	);
}
