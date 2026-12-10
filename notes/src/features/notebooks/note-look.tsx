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
	{ id: "rose", name: "Rose", css: "linear-gradient(120deg,#f7d3dc,#e892ab)" },
	{
		id: "peach",
		name: "Peach",
		css: "linear-gradient(120deg,#fde3cf,#f2a97c)",
	},
	{ id: "sand", name: "Sand", css: "linear-gradient(120deg,#efe6d6,#cdb98f)" },
	{ id: "sage", name: "Sage", css: "linear-gradient(120deg,#dbe8d3,#93b585)" },
	{ id: "sky", name: "Sky", css: "linear-gradient(120deg,#d6e6f8,#86aee0)" },
	{
		id: "lilac",
		name: "Lilac",
		css: "linear-gradient(120deg,#e4dcf5,#a994d8)",
	},
	{ id: "dusk", name: "Dusk", css: "linear-gradient(120deg,#f0c9c9,#7e6aa8)" },
	{ id: "ink", name: "Ink", css: "linear-gradient(120deg,#5b5b66,#22222b)" },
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
	const cover = coverCss(note.props["notables:cover"] as string | undefined);
	const save = useMutation({
		mutationFn: (look: { icon?: string; cover?: string }) =>
			invokeCommand("set_look", { args: { id: note.id, ...look } }),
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
							className="w-fit rounded-xl text-6xl leading-none hover:bg-fill"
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
				<div className="grid grid-cols-4 gap-2">
					{COVERS.map((option) => (
						<button
							key={option.id}
							type="button"
							aria-label={option.name}
							onClick={() => {
								save.mutate({ cover: option.id });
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
							save.mutate({ cover: "" });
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
		<div className="group/look flex flex-col font-sans">
			{cover && (
				<div
					className="relative -mt-10 ml-[calc(50%-50cqw)] h-48 w-[100cqw]"
					style={{ background: cover }}
				>
					<div className="absolute right-6 bottom-3">{pickCover}</div>
				</div>
			)}
			<div
				className={cn(
					"flex items-end gap-1",
					cover ? "relative z-10 -mt-9 mb-1" : "mb-1",
				)}
			>
				{pickIcon}
				{!cover && pickCover}
			</div>
		</div>
	);
}
