import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import type { Artifact } from "@/features/notebooks/notebook";
import {
	NotebookFolderCard,
	NotebookNoteCard,
	NotePreview,
} from "@/features/notebooks/notebook-note-card";
import { preferences } from "@/features/settings/preferences";
import { useWarmBodies } from "./warm-bodies";

const CARD = "overflow-hidden rounded-2xl border border-separator/60 bg-paper";
const DAY = 24 * 60 * 60 * 1000;

type Group = { label: string; items: Artifact[] };

/** Today, the week before it, then older: the groups the Folder board draws. */
function groupByDay(notes: Artifact[], now: number): Group[] {
	const start = new Date(now);
	start.setHours(0, 0, 0, 0);
	const today = start.getTime();
	const groups: Group[] = [
		{ label: "Today", items: [] },
		{ label: "Previous 7 days", items: [] },
		{ label: "Earlier", items: [] },
	];
	for (const note of [...notes].sort((a, b) => b.updatedAt - a.updatedAt)) {
		const at =
			note.updatedAt >= today ? 0 : note.updatedAt >= today - 7 * DAY ? 1 : 2;
		groups[at].items.push(note);
	}
	return groups.filter((group) => group.items.length > 0);
}

function when(at: number, now: number) {
	const date = new Date(at);
	const midnight = new Date(now).setHours(0, 0, 0, 0);
	if (at >= midnight)
		return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
	if (at >= midnight - 7 * DAY)
		return date.toLocaleDateString([], { weekday: "long" });
	return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

/** The first words under the title, for a row's second line. */
function preview(note: Artifact) {
	const lines = note.text.split("\n").map((line) => line.trim());
	const first = lines.findIndex(Boolean);
	const body = lines.slice(first + 1).find(Boolean) ?? "";
	return body
		.replace(/^(?:[-*+]\s+)?(?:\[[ xX]\]\s*)?(?:#+\s*)?/, "")
		.replace(/\s+/g, " ");
}

/**
 * A folder on a phone, as the Folder board draws it: a large title with how
 * much is inside, the folders in one card, then the notes by day as rows.
 */
export function NotebookPhoneFolder({
	artifacts,
	folder,
}: {
	artifacts: Artifact[];
	folder: Artifact;
}) {
	const view = useSelector(preferences, (prefs) => prefs.folderView);
	const now = Date.now();
	const inside = artifacts.filter((a) => a.parentId === folder.id);
	const folders = inside.filter((a) => a.kind !== "file");
	const notes = inside.filter((a) => a.kind === "file");
	useWarmBodies(notes);
	const subtitle = [
		`${notes.length} ${notes.length === 1 ? "note" : "notes"}`,
		folders.length > 0
			? `${folders.length} ${folders.length === 1 ? "folder" : "folders"}`
			: null,
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<div key={view} className="view-in px-4 pt-14 pb-8">
			<Text
				as="h1"
				weight="bold"
				className="px-1 text-[34px]! leading-[41px]! tracking-tight"
			>
				{folder.name}
			</Text>
			<Text as="p" size="body" tone="secondary" className="px-1 pb-3.5">
				{subtitle}
			</Text>

			{folders.length > 0 && view === "gallery" && (
				<div className="grid grid-cols-3 items-start justify-items-center gap-x-2 gap-y-4">
					{folders.map((child) => (
						<NotebookFolderCard
							key={child.id}
							artifact={child}
							contents={artifacts.filter((a) => a.parentId === child.id)}
							where={undefined}
						/>
					))}
				</div>
			)}
			{folders.length > 0 && view === "list" && (
				<div className={CARD}>
					{folders.map((child) => (
						<Link
							key={child.id}
							to="/folder/$id"
							params={{ id: child.id }}
							className="flex h-11 items-center gap-2.5 border-separator/60 border-b ps-3.5 pe-3 text-subheadline text-label last:border-b-0"
						>
							<FolderIcon className="size-[18px] shrink-0 fill-accent text-accent" />
							<span className="min-w-0 grow truncate">{child.name}</span>
							<span className="text-label-secondary tabular-nums">
								{artifacts.filter((a) => a.parentId === child.id).length}
							</span>
							<ChevronRightIcon className="size-4 shrink-0 text-label-tertiary" />
						</Link>
					))}
				</div>
			)}

			{groupByDay(notes, now).map((group) => (
				<section key={group.label}>
					<Text
						as="h2"
						size="title2"
						weight="bold"
						className="px-1 pt-6 pb-2.5"
					>
						{group.label}
					</Text>
					{view === "gallery" ? (
						<div className="grid grid-cols-3 items-start justify-items-center gap-x-2 gap-y-4">
							{group.items.map((note) => (
								<NotebookNoteCard
									key={note.id}
									artifact={note}
									where={undefined}
								/>
							))}
						</div>
					) : (
						<div className={CARD}>
							{group.items.map((note) => (
								<Link
									key={note.id}
									to="/note/$id"
									params={{ id: note.id }}
									className="flex items-center gap-3 border-separator/60 border-b py-2 ps-4 pe-3 text-label last:border-b-0"
								>
									<span className="min-w-0 grow">
										<Text
											as="p"
											size="subheadline"
											weight="bold"
											truncate
											className="text-label!"
										>
											{note.name}
										</Text>
										<Text as="p" size="footnote" tone="secondary" truncate>
											<span className="me-2">{when(note.updatedAt, now)}</span>
											{preview(note)}
										</Text>
									</span>
									<span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-separator/60 bg-surface">
										<span className="absolute top-0 left-0 w-50 origin-top-left scale-[0.22]">
											<NotePreview artifact={note} />
										</span>
									</span>
								</Link>
							))}
						</div>
					)}
				</section>
			))}
		</div>
	);
}
