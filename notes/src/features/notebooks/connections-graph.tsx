import { ArrowExpandIcon } from "@passui/icons/arrow-expand";
import { CalendarIcon } from "@passui/icons/calendar";
import { CheckListIcon } from "@passui/icons/check-list";
import { FolderIcon } from "@passui/icons/folder";
import { MinusIcon } from "@passui/icons/minus";
import { NoteIcon } from "@passui/icons/note";
import { PlusIcon } from "@passui/icons/plus";
import { TagIcon } from "@passui/icons/tag";
import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Empty, EmptyDescription, EmptyTitle } from "@passui/react/empty";
import { SearchField } from "@passui/react/search-field";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { messageOf } from "@/features/security/status";
import { formatAge } from "@/lib/format-age";
import { invokeCommand } from "@/lib/platform";
import { countdownOf, previewOf, tagsOf } from "./note-text";
import {
	type Artifact,
	GRAPH_QUERY_KEY,
	notesIn,
	useArtifacts,
} from "./notebook";

type Graph = { nodes: Artifact[]; edges: [string, string][] };

function lookOf(note: Artifact) {
	if (
		/^- \[[ x]\]/.test(
			note.text
				.split("\n")
				.slice(1)
				.find((line) => line.trim()) ?? "",
		)
	)
		return { Icon: CheckListIcon, color: "bg-fill text-label-secondary" };
	if (countdownOf(note.name, note.text, Date.now()))
		return { Icon: CalendarIcon, color: "bg-accent-soft text-accent-text" };
	return { Icon: NoteIcon, color: "bg-accent-soft text-accent-text" };
}

/** A focused constellation of real notes, following the desktop graph board. */
export function ConnectionsGraph() {
	const { artifacts } = useArtifacts();
	const [query, setQuery] = useState("");
	const [tag, setTag] = useState("");
	const [folder, setFolder] = useState("");
	const [depth, setDepth] = useState("2");
	const [selected, setSelected] = useState<string | null>(null);
	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const drag = useRef<{
		x: number;
		y: number;
		startX: number;
		startY: number;
	} | null>(null);
	const graph = useQuery({
		queryKey: [GRAPH_QUERY_KEY],
		queryFn: () => invokeCommand<Graph>("note_graph"),
	});
	const data = graph.data;
	const folderNotes = folder
		? new Set(notesIn(artifacts, folder).map((note) => note.id))
		: null;
	const matching =
		data?.nodes.filter(
			(note) =>
				note.name.toLowerCase().includes(query.toLowerCase()) &&
				(!tag || tagsOf(note.text).includes(tag)) &&
				(!folderNotes || folderNotes.has(note.id)),
		) ?? [];
	const degree = (id: string) =>
		data?.edges.filter(([from, to]) => from === id || to === id).length ?? 0;
	const focus =
		data?.nodes.find((note) => note.id === selected) ??
		[...matching].sort(
			(a, b) => degree(b.id) - degree(a.id) || a.id.localeCompare(b.id),
		)[0];
	const distance = new Map<string, number>();
	if (focus && data) {
		distance.set(focus.id, 0);
		for (
			let level = 0;
			level < (depth === "all" ? data.nodes.length : Number(depth));
			level++
		) {
			const frontier = [...distance]
				.filter(([, value]) => value === level)
				.map(([id]) => id);
			for (const [from, to] of data.edges) {
				if (frontier.includes(from) && !distance.has(to))
					distance.set(to, level + 1);
				if (frontier.includes(to) && !distance.has(from))
					distance.set(from, level + 1);
			}
		}
	}
	// Include other matching constellations in All, rather than silently losing separate groups.
	if (!query && !tag && !folder && data && depth === "all") {
		for (const note of data.nodes)
			if (!distance.has(note.id)) distance.set(note.id, 3);
	}
	const nodes =
		data?.nodes
			.filter((note) => distance.has(note.id))
			.sort(
				(a, b) =>
					(distance.get(a.id) ?? 0) - (distance.get(b.id) ?? 0) ||
					a.id.localeCompare(b.id),
			)
			.slice(0, 80) ?? [];
	const positions = new Map<string, { x: number; y: number }>();
	if (focus) positions.set(focus.id, { x: 50, y: 48 });
	const rings = new Set(
		nodes
			.filter((note) => note.id !== focus?.id)
			.map((note) => distance.get(note.id) ?? 1),
	);
	for (const ring of rings) {
		const members = nodes.filter((note) => distance.get(note.id) === ring);
		members.forEach((note, index) => {
			const angle =
				members.length === 1
					? -Math.PI / 4
					: -Math.PI * 0.8 + (index * Math.PI * 2) / members.length;
			const radius = ring === 1 ? 28 : Math.min(40, 30 + ring * 4);
			positions.set(note.id, {
				x: 50 + Math.cos(angle) * radius,
				y: 48 + Math.sin(angle) * radius,
			});
		});
	}
	const edges =
		data?.edges.filter(
			([from, to]) => positions.has(from) && positions.has(to),
		) ?? [];
	const availableTags = [
		...new Set(data?.nodes.flatMap((note) => tagsOf(note.text)) ?? []),
	].sort();
	const focusedLook = focus && lookOf(focus);
	const resetView = () => {
		setZoom(1);
		setPan({ x: 0, y: 0 });
	};
	return (
		<section
			className="relative isolate h-full min-h-100 overflow-hidden bg-paper"
			aria-label="Note graph"
		>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(var(--color-label-tertiary)_0.7px,transparent_0.9px)] bg-size-[20px_20px]"
			/>
			<div className="absolute inset-x-4 top-4 z-10 flex flex-wrap items-center gap-1.5">
				<Button
					size="sm"
					variant="secondary"
					className={cn(
						"h-7! rounded-full! px-3! text-caption!",
						!query && !tag && !folder && "bg-label! text-paper!",
					)}
					onClick={() => {
						setQuery("");
						setTag("");
						setFolder("");
						setDepth("all");
						setSelected(null);
						resetView();
					}}
				>
					All
				</Button>
				<Select
					aria-label="Filter graph by tag"
					placeholder="Tags"
					icon={<TagIcon className="size-3.5" />}
					className="h-7! w-auto! max-w-36 rounded-full! text-caption!"
					value={tag || null}
					onValueChange={(value) => {
						setTag(value ?? "");
						setSelected(null);
						resetView();
					}}
					items={[
						{ value: "", label: "All tags" },
						...availableTags.map((value) => ({ value, label: value })),
					]}
				/>
				<Select
					aria-label="Filter graph by folder"
					placeholder="Folder"
					icon={<FolderIcon className="size-3.5" />}
					className="h-7! w-auto! max-w-40 rounded-full! text-caption!"
					value={folder || null}
					onValueChange={(value) => {
						setFolder(value ?? "");
						setSelected(null);
						resetView();
					}}
					items={[
						{ value: "", label: "Every folder" },
						...artifacts
							.filter((note) => note.kind === "folder")
							.map((note) => ({ value: note.id, label: note.name })),
					]}
				/>
				<Select
					aria-label="Connection depth"
					className="h-7! w-auto! rounded-full! text-caption!"
					value={depth}
					onValueChange={(value) => {
						setDepth(value ?? "2");
						resetView();
					}}
					items={[
						{ value: "1", label: "Depth 1" },
						{ value: "2", label: "Depth 2" },
						{ value: "all", label: "All depths" },
					]}
				/>
				<SearchField
					aria-label="Filter graph"
					placeholder="Find a note…"
					className="ms-auto! h-7! w-48! rounded-full! text-caption! max-sm:w-full!"
					value={query}
					onChange={(event) => {
						setQuery(event.target.value);
						setSelected(null);
						resetView();
					}}
				/>
			</div>
			{graph.isError && (
				<Text
					role="alert"
					size="caption"
					tone="danger"
					className="absolute inset-x-5 top-20"
				>
					{messageOf(graph.error)}
				</Text>
			)}
			{graph.isPending && (
				<Text
					role="status"
					size="caption"
					tone="secondary"
					className="absolute inset-0 grid place-items-center"
				>
					Loading connections…
				</Text>
			)}
			{data && !focus && (
				<Empty className="absolute inset-0 m-auto h-fit">
					<EmptyTitle>
						{query || tag || folder
							? "No matching notes"
							: "Nothing linked yet"}
					</EmptyTitle>
					<EmptyDescription>
						Link or embed another note while writing to start a connection.
					</EmptyDescription>
				</Empty>
			)}
			{focus && (
				<>
					<section
						className="absolute inset-0 top-16 bottom-10 touch-none lg:right-72"
						aria-label="Map of connected notes"
						onPointerDown={(event) => {
							if ((event.target as Element).closest("button")) return;
							drag.current = {
								x: event.clientX,
								y: event.clientY,
								startX: pan.x,
								startY: pan.y,
							};
							event.currentTarget.setPointerCapture(event.pointerId);
						}}
						onPointerMove={(event) => {
							if (drag.current)
								setPan({
									x: drag.current.startX + event.clientX - drag.current.x,
									y: drag.current.startY + event.clientY - drag.current.y,
								});
						}}
						onPointerUp={() => {
							drag.current = null;
						}}
						onPointerCancel={() => {
							drag.current = null;
						}}
					>
						<div
							className="absolute inset-0 origin-center"
							style={{
								transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
							}}
						>
							<svg
								aria-hidden
								className="pointer-events-none absolute inset-0 size-full"
								viewBox="0 0 1000 700"
								preserveAspectRatio="none"
							>
								{edges.map(([from, to]) => {
									const a = positions.get(from);
									const b = positions.get(to);
									if (!a || !b) return null;
									const direct = from === focus.id || to === focus.id;
									return (
										<path
											key={`${from}:${to}`}
											d={`M${a.x * 10} ${a.y * 7} Q${(a.x + b.x) * 5 + 22} ${(a.y + b.y) * 3.5 - 12} ${b.x * 10} ${b.y * 7}`}
											fill="none"
											vectorEffect="non-scaling-stroke"
											strokeWidth={direct ? 1.8 : 1.2}
											className={
												direct ? "stroke-accent/50" : "stroke-separator"
											}
										/>
									);
								})}
							</svg>
							{nodes.map((note) => {
								const position = positions.get(note.id);
								if (!position) return null;
								const { Icon, color } = lookOf(note);
								const active = note.id === focus.id;
								return (
									<button
										type="button"
										key={note.id}
										aria-label={`Select ${note.name}`}
										aria-pressed={active}
										onClick={() => {
											setSelected(note.id);
											resetView();
										}}
										className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0 outline-none"
										style={{ left: `${position.x}%`, top: `${position.y}%` }}
									>
										<span
											className={cn(
												"grid place-items-center rounded-full ring-3 ring-paper shadow-md transition-[box-shadow,background-color] group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-accent",
												active
													? "size-17 bg-accent text-accent-foreground shadow-lg outline-6 outline-accent/10 ring-6 ring-accent/15"
													: cn("size-11 group-hover:ring-accent/30", color),
											)}
										>
											<Icon className={active ? "size-7" : "size-5"} />
										</span>
										<span
											className={cn(
												"absolute top-full left-1/2 mt-2 block max-w-44 -translate-x-1/2 truncate rounded-full bg-paper/90 px-2.5 py-1 font-sans text-caption font-medium text-label shadow-sm glass-rim",
												active && "font-semibold",
											)}
										>
											{note.name}
										</span>
									</button>
								);
							})}
						</div>
					</section>
					<aside
						aria-label="Selected note"
						className="absolute top-20 right-4 z-10 w-64 rounded-2xl bg-surface/90 p-4 shadow-xl glass-rim backdrop-blur-xl max-lg:top-auto max-lg:right-16 max-lg:bottom-4 max-sm:left-4 max-sm:w-auto"
					>
						<div className="flex items-center gap-2.5">
							<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
								{focusedLook && <focusedLook.Icon className="size-5" />}
							</span>
							<div className="min-w-0">
								<Text size="subheadline" weight="semibold" className="truncate">
									{focus.name}
								</Text>
								<Text size="caption2" tone="secondary">
									{degree(focus.id)} {degree(focus.id) === 1 ? "link" : "links"}{" "}
									· edited {formatAge(focus.updatedAt, Date.now())}
								</Text>
							</div>
						</div>
						<Text
							size="footnote"
							tone="secondary"
							className="mt-3 line-clamp-4 leading-relaxed"
							style={{ fontFamily: "var(--note-serif)" }}
						>
							{previewOf(focus.text) || "Open this note to keep writing."}
						</Text>
						{tagsOf(focus.text).length > 0 && (
							<div className="mt-2 flex flex-wrap gap-x-2 gap-y-1">
								{tagsOf(focus.text).map((value) => (
									<Link
										key={value}
										to="/tag/$tag"
										params={{ tag: value }}
										className="text-caption text-accent-text no-underline"
									>
										{value}
									</Link>
								))}
							</div>
						)}
						<Link
							to="/note/$id"
							params={{ id: focus.id }}
							className={buttonVariants({
								size: "sm",
								variant: "secondary",
								className:
									"mt-3 h-8! w-full rounded-full! bg-accent-soft! text-accent-text! no-underline",
							})}
						>
							Open note
						</Link>
					</aside>
				</>
			)}
			<div className="absolute right-4 bottom-4 z-10 flex flex-col divide-y divide-separator/50 overflow-hidden rounded-xl bg-surface/90 p-0.5 shadow-md glass-rim backdrop-blur-xl">
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Zoom in"
					className="size-8! rounded-none!"
					disabled={zoom >= 2}
					onClick={() => setZoom((value) => Math.min(2, value + 0.2))}
				>
					<PlusIcon className="size-4" />
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Zoom out"
					className="size-8! rounded-none!"
					disabled={zoom <= 0.6}
					onClick={() => setZoom((value) => Math.max(0.6, value - 0.2))}
				>
					<MinusIcon className="size-4" />
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Fit graph"
					className="size-8! rounded-none!"
					onClick={resetView}
				>
					<ArrowExpandIcon className="size-4" />
				</Button>
			</div>
			{focus && (
				<Text
					size="caption2"
					tone="secondary"
					className="absolute bottom-4 left-5"
				>
					{nodes.length} notes · {edges.length} connections
					{distance.size > 80 ? " · showing first 80 notes" : ""}
				</Text>
			)}
		</section>
	);
}
