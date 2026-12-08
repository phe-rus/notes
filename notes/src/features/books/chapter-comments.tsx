import { IconButton } from "@notables/kernel/components/icon-button";
import { tagHue } from "@notables/kernel/utils/tag-hue";
import { BubbleIcon } from "@passui/icons/bubble";
import { HeartIcon } from "@passui/icons/heart";
import { SendIcon } from "@passui/icons/send";
import { TrashIcon } from "@passui/icons/trash";
import { cn } from "@passui/react/cn";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupTextarea,
} from "@passui/react/input-group";
import { SegmentedControl } from "@passui/react/segmented-control";
import { Text } from "@passui/react/text";
import { useState } from "react";
import { type Comment, useChapterSocial } from "./chapter-social";

const ago = (at: number) => {
	const m = Math.round((Date.now() - at) / 60000);
	if (m < 1) return "just now";
	if (m < 60) return `${m} min ago`;
	const h = Math.round(m / 60);
	if (h < 24) return `${h} h ago`;
	return new Date(at).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
	});
};

function Face({ name, size = "size-8" }: { name: string; size?: string }) {
	const hue = tagHue(name);
	return (
		<span
			className={cn(
				size,
				"grid shrink-0 place-items-center rounded-full font-serif text-sm text-white",
			)}
			style={{
				background: `linear-gradient(145deg, oklch(0.72 0.12 ${hue}), oklch(0.52 0.14 ${hue}))`,
			}}
		>
			{name.slice(0, 1)}
		</span>
	);
}

function Row({
	comment,
	chapter,
	onLike,
	onDelete,
}: {
	comment: Comment;
	chapter?: string;
	onLike: () => void;
	onDelete: () => void;
}) {
	return (
		<li className="group flex gap-3">
			<Face name="You" />
			<div className="grid min-w-0 flex-1 gap-1">
				<div className="flex items-baseline gap-2">
					<Text size="subheadline" weight="semibold">
						You
					</Text>
					<Text size="caption" tone="secondary">
						{ago(comment.at)}
					</Text>
				</div>
				{chapter && (
					<Text size="caption" tone="secondary">
						On {chapter}
					</Text>
				)}
				<Text
					size="subheadline"
					className="whitespace-pre-wrap leading-[1.45] text-label"
				>
					{comment.text}
				</Text>
				<div className="-ms-1.5 mt-0.5 flex items-center gap-0.5">
					<IconButton
						label={comment.liked ? "Unlike" : "Like"}
						aria-pressed={comment.liked}
						className="h-7! w-auto! gap-1 rounded-full px-1.5!"
						onClick={onLike}
					>
						<HeartIcon
							className={cn(
								"size-4",
								comment.liked && "fill-accent text-accent",
							)}
						/>
						{comment.liked && (
							<span className="text-footnote text-accent">1</span>
						)}
					</IconButton>
					<IconButton
						label="Delete comment"
						className="size-7! rounded-full opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
						onClick={onDelete}
					>
						<TrashIcon className="size-4" />
					</IconButton>
				</div>
			</div>
		</li>
	);
}

/** The chapter you are on: a like for the chapter, what readers said, and a place to say something. */
export function ChapterComments({
	bookId,
	chapterId,
	chapterName,
	chapterNumber,
	names,
}: {
	bookId: string;
	chapterId: string;
	chapterName: string;
	chapterNumber: number;
	names: Map<string, string>;
}) {
	const { liked, comments, book, toggleLike, add, likeComment, remove } =
		useChapterSocial(bookId, chapterId);
	const [scope, setScope] = useState<"chapter" | "book">("chapter");
	const [text, setText] = useState("");
	const shown = scope === "chapter" ? comments : book;
	const send = () => {
		const value = text.trim();
		if (!value) return;
		add(value);
		setText("");
	};
	return (
		<div className="flex min-h-0 grow flex-col">
			<div className="grid gap-3 px-4 pt-2 pb-3">
				<div className="flex items-center justify-between gap-3 rounded-2xl bg-fill p-3.5">
					<div className="grid min-w-0 gap-0.5">
						{!/^chapter\b/i.test(chapterName) && (
							<Text size="caption" tone="secondary" className="tracking-wide">
								CHAPTER {chapterNumber}
							</Text>
						)}
						<span className="truncate font-serif text-xl leading-tight">
							{chapterName}
						</span>
						<Text size="caption" tone="secondary">
							{comments.length === 0
								? "No comments yet"
								: `${comments.length} ${comments.length === 1 ? "comment" : "comments"}`}
						</Text>
					</div>
					<IconButton
						label={liked ? "Unlike chapter" : "Like chapter"}
						aria-pressed={liked}
						className={cn(
							"size-10! shrink-0 rounded-full border bg-background!",
							liked ? "border-accent" : "border-separator",
						)}
						onClick={toggleLike}
					>
						<HeartIcon
							className={cn("size-5", liked && "fill-accent text-accent")}
						/>
					</IconButton>
				</div>
				<SegmentedControl
					aria-label="Show comments from"
					value={scope}
					onValueChange={(v) => setScope(v === "book" ? "book" : "chapter")}
					options={[
						{ value: "chapter", label: "This chapter" },
						{
							value: "book",
							label: `Whole book${book.length ? ` · ${book.length}` : ""}`,
						},
					]}
				/>
			</div>
			<div className="min-h-0 grow overflow-y-auto px-4 pb-4">
				{shown.length === 0 ? (
					<div className="grid justify-items-center gap-3 px-8 py-14 text-center">
						<span className="grid size-14 place-items-center rounded-full bg-fill text-label-secondary">
							<BubbleIcon className="size-6" />
						</span>
						<div className="grid gap-1">
							<Text size="subheadline" weight="semibold">
								Start the conversation
							</Text>
							<Text size="footnote" tone="secondary">
								Say what you made of {chapterName}. Only you can see it for now.
							</Text>
						</div>
					</div>
				) : (
					<ul className="m-0 grid list-none gap-5 p-0 pt-1">
						{shown.map((c) => (
							<Row
								key={c.id}
								comment={c}
								chapter={scope === "book" ? names.get(c.chapterId) : undefined}
								onLike={() => likeComment(c.id)}
								onDelete={() => remove(c.id)}
							/>
						))}
					</ul>
				)}
			</div>
			<form
				className="p-3 pt-0"
				onSubmit={(event) => {
					event.preventDefault();
					send();
				}}
			>
				<InputGroup>
					<InputGroupTextarea
						rows={1}
						value={text}
						placeholder={`Comment on ${chapterName}`}
						onChange={(event) => setText(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter" && !event.shiftKey) {
								event.preventDefault();
								send();
							}
						}}
					/>
					<InputGroupAddon align="end">
						<InputGroupButton
							type="submit"
							variant={text.trim() ? "accent" : "ghost"}
							aria-label="Send"
							disabled={!text.trim()}
						>
							<SendIcon />
						</InputGroupButton>
					</InputGroupAddon>
				</InputGroup>
			</form>
		</div>
	);
}
