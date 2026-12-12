import { pickImages, useBlobUrl } from "@notables/kernel/utils/blobs";
import {
	EMOJI,
	findEmoji,
	recentEmoji,
	rememberEmoji,
} from "@notables/kernel/utils/emoji";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from "@passui/react/popover";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { invokeCommand } from "@/lib/platform";
import { type Artifact, refreshNotebook } from "./notebook";

/** The covers a note can wear: soft colour washes in the notebook's own palette. */
export const COVERS = [
	{
		id: "rose",
		name: "Rose",
		css: "radial-gradient(at 12% 15%,#ffc2d4 0,transparent 55%),radial-gradient(at 85% 25%,#ffd9c2 0,transparent 50%),radial-gradient(at 55% 95%,#f6a6c6 0,transparent 55%),#fde4ec",
	},
	{
		id: "peach",
		name: "Peach",
		css: "radial-gradient(at 12% 15%,#ffd2a8 0,transparent 55%),radial-gradient(at 85% 25%,#ffe7b3 0,transparent 50%),radial-gradient(at 55% 95%,#ffb4a0 0,transparent 55%),#fff0e0",
	},
	{
		id: "sand",
		name: "Sand",
		css: "radial-gradient(at 12% 15%,#eadcc0 0,transparent 55%),radial-gradient(at 85% 25%,#f6ead2 0,transparent 50%),radial-gradient(at 55% 95%,#d9c5a0 0,transparent 55%),#f4ecdc",
	},
	{
		id: "sage",
		name: "Sage",
		css: "radial-gradient(at 12% 15%,#c9e5c4 0,transparent 55%),radial-gradient(at 85% 25%,#e3f1c8 0,transparent 50%),radial-gradient(at 55% 95%,#a6d3c0 0,transparent 55%),#e9f4e4",
	},
	{
		id: "sky",
		name: "Sky",
		css: "radial-gradient(at 12% 15%,#b9dcff 0,transparent 55%),radial-gradient(at 85% 25%,#d6e8ff 0,transparent 50%),radial-gradient(at 55% 95%,#a3c8f5 0,transparent 55%),#e3f0ff",
	},
	{
		id: "lilac",
		name: "Lilac",
		css: "radial-gradient(at 12% 15%,#d9c9ff 0,transparent 55%),radial-gradient(at 85% 25%,#f0c9f0 0,transparent 50%),radial-gradient(at 55% 95%,#b9b4f5 0,transparent 55%),#ece6ff",
	},
	{
		id: "dusk",
		name: "Dusk",
		css: "radial-gradient(at 12% 15%,#ffb3b3 0,transparent 55%),radial-gradient(at 85% 25%,#c6a8ff 0,transparent 50%),radial-gradient(at 55% 95%,#8fa4ff 0,transparent 55%),#e6d4f4",
	},
	{
		id: "ink",
		name: "Ink",
		css: "radial-gradient(at 12% 15%,#5a5f78 0,transparent 55%),radial-gradient(at 85% 25%,#3b3f55 0,transparent 50%),radial-gradient(at 55% 95%,#6b5a78 0,transparent 55%),#262833",
	},
] as const;

const coverCss = (id: string | undefined) =>
	COVERS.find((cover) => cover.id === id)?.css;

/** A note's page icon (one emoji) and cover, above its folder line. Both are optional and set from here. */
export function NoteLook({ note }: { note: Artifact }) {
	const client = useQueryClient();
	const icon =
		typeof note.props["notables:icon"] === "string"
			? (note.props["notables:icon"] as string)
			: "";
	const preset = coverCss(note.props["notables:cover"] as string | undefined);
	const imageId =
		typeof note.props["notables:coverimage"] === "string"
			? (note.props["notables:coverimage"] as string)
			: "";
	const imageUrl = useBlobUrl(imageId, "image/jpeg", "");
	const cover = imageId
		? `center / cover no-repeat url("${imageUrl}"), var(--color-fill)`
		: preset;
	const save = useMutation({
		mutationFn: (look: {
			icon?: string;
			cover?: string;
			width?: string;
			small?: string;
			coverImage?: string;
		}) => invokeCommand("set_look", { args: { id: note.id, ...look } }),
		onSuccess: () => refreshNotebook(client),
	});
	const [iconOpen, setIconOpen] = useState(false);
	const [coverOpen, setCoverOpen] = useState(false);
	const [query, setQuery] = useState("");
	const choices = query.trim()
		? findEmoji(query, 48)
		: [...recentEmoji(), ...EMOJI]
				.filter((e, i, all) => all.findIndex((x) => x.glyph === e.glyph) === i)
				.slice(0, 72);
	const quiet =
		"opacity-0 transition-opacity group-hover/look:opacity-100 focus-within:opacity-100 data-[open]:opacity-100";

	const pickIcon = (
		<Popover
			open={iconOpen}
			placement="bottom-start"
			onOpenChange={({ open }) => setIconOpen(open)}
		>
			<PopoverTrigger
				render={
					icon ? (
						<button
							type="button"
							aria-label="Change the page icon"
							className="w-fit rounded-xl text-4xl leading-none hover:bg-fill"
						/>
					) : (
						<Button
							variant="ghost"
							size="sm"
							className={cn("text-label-tertiary", quiet)}
						/>
					)
				}
			>
				{icon || "Add icon"}
			</PopoverTrigger>
			<PopoverContent className="grid w-72! gap-2 rounded-lg! p-2!">
				<PopoverTitle className="sr-only">Page icon</PopoverTitle>
				<PopoverDescription className="sr-only">
					Pick an emoji for this note
				</PopoverDescription>
				<Input
					aria-label="Search emoji"
					placeholder="Search emoji"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				<div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">
					{choices.map((emoji) => (
						<button
							key={emoji.glyph}
							type="button"
							title={emoji.name}
							onClick={() => {
								rememberEmoji(emoji.glyph);
								save.mutate({ icon: emoji.glyph });
								setIconOpen(false);
							}}
							className="grid size-8 place-items-center rounded-md text-xl hover:bg-fill"
						>
							{emoji.glyph}
						</button>
					))}
				</div>
				{icon && (
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							save.mutate({ icon: "" });
							setIconOpen(false);
						}}
					>
						Remove the icon
					</Button>
				)}
			</PopoverContent>
		</Popover>
	);

	const pickCover = (
		<Popover
			open={coverOpen}
			placement="bottom-start"
			onOpenChange={({ open }) => setCoverOpen(open)}
		>
			<PopoverTrigger
				render={
					<Button
						variant="ghost"
						size="sm"
						className={cn(
							"text-label-tertiary",
							cover ? "bg-paper/80!" : quiet,
						)}
					/>
				}
			>
				{cover ? "Change cover" : "Add cover"}
			</PopoverTrigger>
			<PopoverContent className="grid w-64! gap-2 rounded-lg! p-2!">
				<PopoverTitle className="sr-only">Cover</PopoverTitle>
				<PopoverDescription className="sr-only">
					Pick a cover for this note
				</PopoverDescription>
				<Button
					variant="secondary"
					size="sm"
					onClick={async () => {
						try {
							const picked = await pickImages(false);
							const image = picked?.[0];
							if (!image) return;
							save.mutate({ coverImage: image.blobId, cover: "" });
							setCoverOpen(false);
						} catch {
							// The chooser was closed or the file could not be read: nothing changes.
						}
					}}
				>
					Choose a picture
				</Button>
				<div className="grid grid-cols-4 gap-2">
					{COVERS.map((option) => (
						<button
							key={option.id}
							type="button"
							aria-label={option.name}
							onClick={() => {
								save.mutate({ cover: option.id, coverImage: "" });
								setCoverOpen(false);
							}}
							className="h-10 rounded-md border border-separator/60"
							style={{ background: option.css }}
						/>
					))}
				</div>
				{cover && (
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							save.mutate({ cover: "", coverImage: "" });
							setCoverOpen(false);
						}}
					>
						Remove the cover
					</Button>
				)}
			</PopoverContent>
		</Popover>
	);

	return (
		<div
			className={cn(
				"group/look flex flex-col font-sans",
				// With nothing set the row takes no room: it appears over the empty page edge on hover.
				!(cover || icon) && "relative h-0",
			)}
		>
			{cover && (
				<div
					className="relative -mt-24 ml-[calc(50%-50cqw)] h-56 w-[100cqw]"
					style={{ background: cover }}
				>
					<div className="absolute right-6 bottom-3">{pickCover}</div>
				</div>
			)}
			<div
				className={cn(
					"flex items-end gap-1",
					cover || icon
						? cover
							? "relative z-10 -mt-6 mb-2"
							: "mb-1"
						: "absolute -top-10 left-0 h-10 opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100",
				)}
			>
				{pickIcon}
				{!cover && pickCover}
			</div>
		</div>
	);
}
