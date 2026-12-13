import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FolderAddIcon } from "@passui/icons/folder-add";
import { MoreIcon } from "@passui/icons/more";
import { PlusIcon } from "@passui/icons/plus";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { Input } from "@passui/react/input";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useMemo, useState } from "react";
import { BookCover } from "@/components/books/book-cover";
import { BARE, CoverPicker } from "@/components/books/book-form";
import { contentsOf, useSetBook, useSetChapter } from "@/features/books/book";
import {
	type Artifact,
	type BookConfig,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

/** What one note in the Manuscript is called, by the kind of book. Never assumes chapters. */
export const UNITS: Record<string, [string, string]> = {
	novel: ["chapter", "chapters"],
	lightNovel: ["chapter", "chapters"],
	manga: ["chapter", "chapters"],
	collection: ["piece", "pieces"],
	periodical: ["article", "articles"],
};

const DANGER = "text-danger! data-[highlighted]:bg-danger/15!";

/**
 * Whatever is in the Manuscript, as it is arranged: notes in order, and folders as groups at any
 * depth (volumes, parts, seasons, sections, or none). The book decides nothing about the shape.
 * Each note and group has a menu to rename it, move it up or down, mark it Ready or remove it.
 */
export function Manuscript({
	folder,
	artifacts,
}: {
	folder: Artifact;
	artifacts: Artifact[];
}) {
	const config = folder.book as BookConfig;
	const [one, many] = UNITS[config.kind] ?? UNITS.novel;
	const root =
		artifacts.find(
			(a) =>
				a.parentId === folder.id &&
				a.kind === "folder" &&
				a.name.trim().toLowerCase() === "manuscript",
		) ?? folder;
	const { chapters, words } = useMemo(
		() => contentsOf(artifacts, folder),
		[artifacts, folder],
	);
	const status = useMemo(
		() => new Map(chapters.map((c, i) => [c.note.id, { c, number: i + 1 }])),
		[chapters],
	);
	const ready = chapters.filter((c) => c.ready).length;
	const setChapter = useSetChapter();
	const setBook = useSetBook();
	const client = useQueryClient();
	const navigate = useNavigate();
	const refresh = () => refreshNotebook(client);
	const [folded, setFolded] = useState<Set<string>>(new Set());
	const [renaming, setRenaming] = useState<string | null>(null);

	const make = useMutation({
		mutationFn: async (args: {
			name: string;
			kind: "file" | "folder";
			parentId: string;
		}) => (await invokeCommand("create_artifact", { args })) as Artifact,
		onSuccess: async (made) => {
			await refresh();
			if (made.kind === "file")
				void navigate({ to: "/$id", params: { id: made.id } });
			else setRenaming(made.id);
		},
	});
	const cover = useMutation({
		mutationFn: (args: { id: string; blobId: string | null }) =>
			invokeCommand("set_cover", {
				args: { id: args.id, blobId: args.blobId },
			}),
		onSuccess: refresh,
	});
	const rename = useMutation({
		mutationFn: (args: { id: string; name: string }) =>
			invokeCommand("rename_artifact", { args }),
		onSuccess: refresh,
	});
	const move = useMutation({
		mutationFn: (args: {
			id: string;
			parentId: string | null;
			beforeId: string | null;
		}) => invokeCommand("move_artifact", { args }),
		onSuccess: refresh,
	});
	const remove = useMutation({
		mutationFn: (id: string) =>
			invokeCommand<void>("delete_artifact", { args: { id } }),
		onSuccess: refresh,
	});

	const kids = (id: string) =>
		artifacts.filter(
			(a) => a.parentId === id && (a.kind === "folder" || !a.sensitive),
		);
	/** The notes under a folder, at any depth. */
	const notesIn = (id: string): Artifact[] =>
		kids(id).flatMap((a) => (a.kind === "folder" ? notesIn(a.id) : [a]));
	const markAll = async (id: string) => {
		for (const note of notesIn(id))
			if (!status.get(note.id)?.c.ready)
				await setChapter.mutateAsync({
					id: note.id,
					chapterState: "ready",
				});
	};
	/** One step up or down among the folder's own siblings. */
	const step = (item: Artifact, by: -1 | 1) => {
		const sibs = artifacts.filter((a) => a.parentId === item.parentId);
		const at = sibs.findIndex((a) => a.id === item.id);
		const target = sibs[at + by];
		if (!target) return;
		const beforeId = by === -1 ? target.id : (sibs[at + 2]?.id ?? null);
		move.mutate({ id: item.id, parentId: item.parentId, beforeId });
	};
	const place = (item: Artifact) => {
		const sibs = artifacts.filter((a) => a.parentId === item.parentId);
		const at = sibs.findIndex((a) => a.id === item.id);
		return { first: at <= 0, last: at === sibs.length - 1 };
	};

	/** The name, or a field to change it in when the menu asked to rename. */
	const nameOf = (item: Artifact, className: string): ReactNode =>
		renaming === item.id ? (
			<Input
				aria-label={`Rename ${item.name}`}
				autoFocus
				defaultValue={item.name}
				maxLength={200}
				className={cn(BARE, "h-7! min-w-0 grow")}
				onFocus={(e) => e.currentTarget.select()}
				onBlur={(e) => {
					const name = e.currentTarget.value.trim();
					setRenaming(null);
					if (name && name !== item.name) rename.mutate({ id: item.id, name });
				}}
				onKeyDown={(e) => {
					if (e.key === "Enter") e.currentTarget.blur();
					if (e.key === "Escape") {
						e.currentTarget.value = item.name;
						e.currentTarget.blur();
					}
				}}
			/>
		) : item.kind === "folder" ? (
			<span className={className}>{item.name}</span>
		) : (
			<Link
				to="/$id"
				params={{ id: item.id }}
				className={cn(className, "no-underline")}
			>
				{item.name}
			</Link>
		);

	const menu = (item: Artifact, extra?: ReactNode) => {
		const at = place(item);
		return (
			<DropdownMenu placement="bottom-end">
				<DropdownMenuTrigger
					render={
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							className="shrink-0 rounded-full"
							aria-label={`Options for ${item.name}`}
						/>
					}
				>
					<MoreIcon className="size-4" />
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuItem
						value="rename"
						onSelect={() => setRenaming(item.id)}
					>
						Rename
					</DropdownMenuItem>
					{extra}
					<DropdownMenuItem
						value="up"
						disabled={at.first}
						onSelect={() => step(item, -1)}
					>
						Move up
					</DropdownMenuItem>
					<DropdownMenuItem
						value="down"
						disabled={at.last}
						onSelect={() => step(item, 1)}
					>
						Move down
					</DropdownMenuItem>
					<DropdownMenuItem
						value="delete"
						className={DANGER}
						onSelect={() => remove.mutate(item.id)}
					>
						{item.kind === "folder" ? "Delete group" : "Delete"}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		);
	};

	const rows = (parent: Artifact, depth: number): ReactNode =>
		kids(parent.id).map((item) => {
			const pad = { paddingInlineStart: `${depth * 1.25 + 0.5}rem` };
			if (item.kind === "folder") {
				const closed = folded.has(item.id);
				const inside = notesIn(item.id);
				const done = inside.filter((n) => status.get(n.id)?.c.ready).length;
				const image =
					typeof item.props["notables:cover"] === "string"
						? (item.props["notables:cover"] as string)
						: null;
				return (
					<li key={item.id} className="contents">
						<div
							className="group/g flex items-center gap-2 rounded-lg py-1.5 pe-2 hover:bg-fill/60"
							style={pad}
						>
							<CoverPicker
								label={`Cover of ${item.name}`}
								hasImage={image !== null}
								onPick={(blobId) => cover.mutate({ id: item.id, blobId })}
								onClear={() => cover.mutate({ id: item.id, blobId: null })}
							>
								<BookCover
									small
									title={item.name}
									imageId={image}
									className="w-8 rounded-[3px]"
								/>
							</CoverPicker>
							{renaming === item.id ? (
								nameOf(item, "")
							) : (
								<Button
									type="button"
									variant="ghost"
									className="h-7 min-w-0 grow justify-start gap-1.5 px-1 font-normal!"
									aria-expanded={!closed}
									onClick={() =>
										setFolded((set) => {
											const next = new Set(set);
											if (!next.delete(item.id)) next.add(item.id);
											return next;
										})
									}
								>
									{closed ? (
										<ChevronRightIcon className="size-3.5 shrink-0 text-label-tertiary" />
									) : (
										<ChevronDownIcon className="size-3.5 shrink-0 text-label-tertiary" />
									)}
									<span className="truncate text-subheadline font-medium">
										{item.name}
									</span>
								</Button>
							)}
							<span className="shrink-0 text-footnote text-label-tertiary tabular-nums">
								{inside.length === 0
									? "Empty"
									: `${done} of ${inside.length} ready · ${inside
											.reduce((n, a) => n + a.words, 0)
											.toLocaleString()} words`}
							</span>
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								className="shrink-0 rounded-full opacity-0 group-hover/g:opacity-100 focus-visible:opacity-100"
								aria-label={`Add a ${one} to ${item.name}`}
								onClick={() =>
									make.mutate({
										name: "Untitled",
										kind: "file",
										parentId: item.id,
									})
								}
							>
								<PlusIcon className="size-3.5" />
							</Button>
							{menu(
								item,
								<>
									<DropdownMenuItem
										value="group"
										onSelect={() =>
											make.mutate({
												name: "Untitled group",
												kind: "folder",
												parentId: item.id,
											})
										}
									>
										Add a group inside
									</DropdownMenuItem>
									<DropdownMenuItem
										value="ready"
										disabled={inside.length === 0 || done === inside.length}
										onSelect={() => void markAll(item.id)}
									>
										Mark all Ready
									</DropdownMenuItem>
								</>,
							)}
						</div>
						{!closed && rows(item, depth + 1)}
					</li>
				);
			}
			const entry = status.get(item.id);
			if (!entry) return null;
			return (
				<li key={item.id} className="contents">
					<div
						className="flex items-center gap-3 rounded-lg py-1.5 pe-2 hover:bg-fill/60"
						style={pad}
					>
						{config.numbered && (
							<span className="w-6 text-end text-footnote text-label-tertiary tabular-nums">
								{entry.number}
							</span>
						)}
						{nameOf(item, "min-w-0 grow truncate text-subheadline text-label")}
						<span className="shrink-0 text-footnote text-label-tertiary tabular-nums">
							{item.words.toLocaleString()} words
						</span>
						<Button
							type="button"
							variant="ghost"
							size="xs"
							aria-pressed={entry.c.ready}
							className={cn(
								"w-16 shrink-0 rounded-full font-normal!",
								entry.c.ready
									? "bg-accent-soft! text-accent-text!"
									: "text-label-secondary",
							)}
							onClick={() =>
								setChapter.mutate({
									id: item.id,
									chapterState: entry.c.ready ? "draft" : "ready",
								})
							}
						>
							{entry.c.ready ? "Ready" : "Draft"}
						</Button>
						{menu(item)}
					</div>
				</li>
			);
		});

	return (
		<div className="grid max-w-2xl gap-4">
			<div className="grid gap-2 rounded-2xl bg-fill/45 px-4 py-3">
				<div className="flex items-baseline justify-between gap-3">
					<Text size="subheadline" weight="semibold">
						{ready} of {chapters.length} {chapters.length === 1 ? one : many}{" "}
						ready
					</Text>
					<Text size="footnote" tone="secondary">
						{words.toLocaleString()} words
					</Text>
				</div>
				<div
					role="progressbar"
					aria-valuenow={ready}
					aria-valuemax={chapters.length}
					aria-label="Notes marked Ready"
					className="h-1.5 overflow-hidden rounded-full bg-fill"
				>
					<div
						className="h-full rounded-full bg-accent transition-[width]"
						style={{
							width: `${chapters.length ? (ready / chapters.length) * 100 : 0}%`,
						}}
					/>
				</div>
			</div>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<Text size="footnote" tone="secondary">
					Only the Manuscript is published, in this order. Folders are optional
					groups.
				</Text>
				<div className="flex shrink-0 items-center gap-2">
					<Switch
						size="sm"
						checked={config.numbered}
						aria-label={`Number the ${many}`}
						onCheckedChange={(numbered) =>
							setBook.mutate({ id: folder.id, book: { ...config, numbered } })
						}
					>
						Number
					</Switch>
					<Button
						type="button"
						variant="secondary"
						size="xs"
						className="rounded-full"
						disabled={make.isPending}
						onClick={() =>
							make.mutate({
								name: "Untitled group",
								kind: "folder",
								parentId: root.id,
							})
						}
					>
						<FolderAddIcon className="size-3.5" />
						Add group
					</Button>
					<Button
						type="button"
						size="xs"
						className="rounded-full"
						disabled={make.isPending}
						onClick={() =>
							make.mutate({ name: "Untitled", kind: "file", parentId: root.id })
						}
					>
						<PlusIcon className="size-3.5" />
						Add {one}
					</Button>
				</div>
			</div>
			{chapters.length === 0 && kids(root.id).length === 0 ? (
				<Text size="subheadline" tone="secondary" className="py-6">
					Nothing here yet. Add a {one}, or drop notes into the Manuscript
					folder.
				</Text>
			) : (
				<ol className="m-0 grid list-none gap-0.5 p-0">{rows(root, 0)}</ol>
			)}
		</div>
	);
}
