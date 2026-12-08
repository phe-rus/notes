import { ArrowExpandIcon } from "@passui/icons/arrow-expand";
import { MinusIcon } from "@passui/icons/minus";
import { PlusIcon } from "@passui/icons/plus";
import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Empty, EmptyDescription, EmptyTitle } from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { messageOf } from "@/features/security/status";
import { formatAge } from "@/lib/format-age";
import { invokeCommand } from "@/lib/platform";
import { useGraphFilters } from "./graph-filters";
import { previewOf } from "./note-text";
import {
	ALL_NOTES_ID,
	type Artifact,
	GRAPH_QUERY_KEY,
	notesIn,
	useArtifacts,
} from "./notebook";

type Graph = {
	nodes: Artifact[];
	edges: [string, string][];
	contains: [string, string][];
};

const MAX_NODES = 200;

function hash(text: string) {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return (h >>> 0) / 4294967295;
}

/** A force layout run once: notes push apart, ties pull together, folders gather their notes. */
function layout(ids: string[], ties: [string, string, number][]) {
	const n = ids.length;
	const at = new Map(ids.map((id, i) => [id, i]));
	const x = new Float64Array(n);
	const y = new Float64Array(n);
	ids.forEach((id, i) => {
		const angle = hash(id) * Math.PI * 2;
		const radius = 60 + hash(`${id}r`) * 260;
		x[i] = Math.cos(angle) * radius * 1.5;
		y[i] = Math.sin(angle) * radius;
	});
	const springs = ties.flatMap(([a, b, length]) => {
		const from = at.get(a);
		const to = at.get(b);
		return from === undefined || to === undefined ? [] : [[from, to, length]];
	});
	const steps = 280;
	for (let step = 0; step < steps; step++) {
		const cool = 1 - step / steps;
		const fx = new Float64Array(n);
		const fy = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			for (let j = i + 1; j < n; j++) {
				const dx = x[i] - x[j];
				const dy = y[i] - y[j];
				const d2 = dx * dx + dy * dy + 0.5;
				const d = Math.sqrt(d2);
				const push = 2600 / d2;
				fx[i] += (dx / d) * push;
				fy[i] += (dy / d) * push;
				fx[j] -= (dx / d) * push;
				fy[j] -= (dy / d) * push;
			}
		}
		for (const [i, j, length] of springs) {
			const dx = x[j] - x[i];
			const dy = y[j] - y[i];
			const d = Math.sqrt(dx * dx + dy * dy) + 0.01;
			const pull = (d - length) * 0.05;
			fx[i] += (dx / d) * pull;
			fy[i] += (dy / d) * pull;
			fx[j] -= (dx / d) * pull;
			fy[j] -= (dy / d) * pull;
		}
		for (let i = 0; i < n; i++) {
			fx[i] -= x[i] * 0.006;
			fy[i] -= y[i] * 0.01;
			x[i] += Math.max(-9, Math.min(9, fx[i])) * cool;
			y[i] += Math.max(-9, Math.min(9, fy[i])) * cool;
		}
	}
	const minX = Math.min(...x);
	const maxX = Math.max(...x);
	const minY = Math.min(...y);
	const maxY = Math.max(...y);
	const out = new Map<string, { x: number; y: number }>();
	ids.forEach((id, i) => {
		out.set(id, {
			x: 6 + ((x[i] - minX) / (maxX - minX || 1)) * 88,
			y: 12 + ((y[i] - minY) / (maxY - minY || 1)) * 80,
		});
	});
	return out;
}

/** Every note as a small dot in one swarm: links and folders draw it together, filters dim the rest. */
export function ConnectionsGraph() {
	const { artifacts } = useArtifacts();
	const { query, tag, folder } = useGraphFilters();
	const [selected, setSelected] = useState<string | null>(null);
	const [hover, setHover] = useState<string | null>(null);
	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const drag = useRef<{
		x: number;
		y: number;
		startX: number;
		startY: number;
		moved: boolean;
	} | null>(null);
	const graph = useQuery({
		queryKey: [GRAPH_QUERY_KEY],
		queryFn: () => invokeCommand<Graph>("note_graph"),
	});
	const data = graph.data;

	const swarm = useMemo(() => {
		if (!data) return null;
		const degree = new Map<string, number>();
		const near = new Map<string, Set<string>>();
		const tie = (a: string, b: string, counts: boolean) => {
			if (counts) {
				degree.set(a, (degree.get(a) ?? 0) + 1);
				degree.set(b, (degree.get(b) ?? 0) + 1);
			}
			if (!near.has(a)) near.set(a, new Set());
			if (!near.has(b)) near.set(b, new Set());
			near.get(a)?.add(b);
			near.get(b)?.add(a);
		};
		for (const [a, b] of data.edges) tie(a, b, true);
		const children = new Map<string, number>();
		for (const [a, b] of data.contains) {
			tie(a, b, false);
			children.set(a, (children.get(a) ?? 0) + 1);
		}
		const nodes = data.nodes
			.filter((note) => note.id !== ALL_NOTES_ID)
			.sort(
				(a, b) =>
					Number(b.kind === "folder") - Number(a.kind === "folder") ||
					(degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) ||
					a.id.localeCompare(b.id),
			)
			.slice(0, MAX_NODES);
		const ids = new Set(nodes.map((node) => node.id));
		const links = data.edges.filter(([a, b]) => ids.has(a) && ids.has(b));
		const holds = data.contains.filter(([a, b]) => ids.has(a) && ids.has(b));
		const positions = layout(
			nodes.map((node) => node.id),
			[
				...links.map(([a, b]) => [a, b, 70] as [string, string, number]),
				...holds.map(([a, b]) => [a, b, 34] as [string, string, number]),
			],
		);
		return {
			nodes,
			links,
			holds,
			positions,
			degree,
			near,
			children,
			total: data.nodes.length,
		};
	}, [data]);

	const folderNotes = useMemo(
		() =>
			folder
				? new Set(notesIn(artifacts, folder).map((note) => note.id))
				: null,
		[artifacts, folder],
	);
	const filtering = Boolean(query || tag || folder);
	const matches = (note: Artifact) =>
		note.name.toLowerCase().includes(query.toLowerCase()) &&
		(!tag || note.tags.includes(tag)) &&
		(!folderNotes || folderNotes.has(note.id) || note.id === folder);
	const spotlight = hover ?? selected;
	const lit = (note: Artifact) => {
		if (spotlight)
			return note.id === spotlight || swarm?.near.get(spotlight)?.has(note.id);
		return !filtering || matches(note);
	};
	const resetView = () => {
		setZoom(1);
		setPan({ x: 0, y: 0 });
	};
	const chosen = swarm?.nodes.find((note) => note.id === selected);

	return (
		<section
			className="absolute inset-0 isolate overflow-hidden bg-paper"
			aria-label="Note graph"
		>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(var(--color-label-tertiary)_0.7px,transparent_0.9px)] bg-size-[20px_20px]"
			/>
			{graph.isError && (
				<Text
					role="alert"
					size="caption"
					tone="danger"
					className="absolute inset-x-5 top-16"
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
			{swarm && swarm.nodes.length === 0 && (
				<Empty className="absolute inset-0 m-auto h-fit">
					<EmptyTitle>Nothing here yet</EmptyTitle>
					<EmptyDescription>
						Notes and folders appear here as dots, joined by their links.
					</EmptyDescription>
				</Empty>
			)}
			{swarm && swarm.nodes.length > 0 && (
				<section
					className="absolute inset-0 touch-none"
					aria-label="Map of notes"
					onPointerDown={(event) => {
						if ((event.target as Element).closest("button")) return;
						drag.current = {
							x: event.clientX,
							y: event.clientY,
							startX: pan.x,
							startY: pan.y,
							moved: false,
						};
						event.currentTarget.setPointerCapture(event.pointerId);
					}}
					onPointerMove={(event) => {
						const d = drag.current;
						if (!d) return;
						d.moved = true;
						setPan({
							x: d.startX + event.clientX - d.x,
							y: d.startY + event.clientY - d.y,
						});
					}}
					onPointerUp={() => {
						if (drag.current && !drag.current.moved) setSelected(null);
						drag.current = null;
					}}
					onPointerCancel={() => {
						drag.current = null;
					}}
					onWheel={(event) =>
						setZoom((value) =>
							Math.max(0.5, Math.min(3, value - event.deltaY * 0.0015)),
						)
					}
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
							{[...swarm.holds, ...swarm.links].map(([from, to], index) => {
								const a = swarm.positions.get(from);
								const b = swarm.positions.get(to);
								if (!a || !b) return null;
								const isLink = index >= swarm.holds.length;
								const on = !spotlight || from === spotlight || to === spotlight;
								return (
									<path
										key={`${isLink ? "l" : "c"}:${from}:${to}`}
										d={`M${a.x * 10} ${a.y * 7} Q${(a.x + b.x) * 5 + 8} ${(a.y + b.y) * 3.5 - 6} ${b.x * 10} ${b.y * 7}`}
										fill="none"
										vectorEffect="non-scaling-stroke"
										strokeWidth={isLink ? 1.2 : 0.8}
										className={cn(
											"transition-opacity",
											isLink ? "stroke-accent/45" : "stroke-label-tertiary/40",
											!on && "opacity-15",
										)}
									/>
								);
							})}
						</svg>
						{swarm.nodes.map((note) => {
							const position = swarm.positions.get(note.id);
							if (!position) return null;
							const isFolder = note.kind === "folder";
							const links = swarm.degree.get(note.id) ?? 0;
							const size = isFolder
								? 12 + Math.min(swarm.children.get(note.id) ?? 0, 24) * 0.55
								: 7 + Math.min(links, 8) * 1.4;
							const on = lit(note);
							const named =
								isFolder ||
								links >= 2 ||
								note.id === spotlight ||
								(filtering && !spotlight && on);
							return (
								<button
									type="button"
									key={note.id}
									aria-label={note.name}
									aria-pressed={note.id === selected}
									onClick={() => setSelected(note.id)}
									onPointerEnter={() => setHover(note.id)}
									onPointerLeave={() => setHover(null)}
									onFocus={() => setHover(note.id)}
									onBlur={() => setHover(null)}
									className={cn(
										"group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-1.5 outline-none transition-opacity",
										!on && "opacity-20",
									)}
									style={{ left: `${position.x}%`, top: `${position.y}%` }}
								>
									<span
										className={cn(
											"block rounded-full ring-2 ring-paper transition-transform group-hover:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent",
											isFolder ? "bg-accent" : "bg-label-tertiary",
											!isFolder && links > 0 && "bg-accent/60",
											note.id === selected &&
												"outline-2 outline-offset-2 outline-accent",
										)}
										style={{ width: size, height: size }}
									/>
									{named && (
										<span
											className={cn(
												"pointer-events-none absolute top-full left-1/2 -mt-0.5 block max-w-36 -translate-x-1/2 truncate text-center font-sans text-caption2 text-label-secondary",
												(isFolder || note.id === spotlight) &&
													"font-semibold text-label",
											)}
										>
											{note.name}
										</span>
									)}
								</button>
							);
						})}
					</div>
				</section>
			)}
			{chosen && swarm && (
				<aside
					aria-label="Selected note"
					className="absolute top-16 right-4 z-10 w-60 rounded-2xl bg-surface/90 p-3.5 shadow-xl glass-rim backdrop-blur-xl max-sm:left-4 max-sm:w-auto"
				>
					<Text size="subheadline" weight="semibold" className="truncate">
						{chosen.name}
					</Text>
					<Text size="caption2" tone="secondary">
						{chosen.kind === "folder"
							? `${swarm.children.get(chosen.id) ?? 0} inside`
							: `${swarm.degree.get(chosen.id) ?? 0} links`}{" "}
						· edited {formatAge(chosen.updatedAt, Date.now())}
					</Text>
					{chosen.kind !== "folder" && (
						<Text
							size="footnote"
							tone="secondary"
							className="mt-2 line-clamp-3 leading-relaxed"
							style={{ fontFamily: "var(--note-serif)" }}
						>
							{previewOf(chosen.text) || "Open this note to keep writing."}
						</Text>
					)}
					{chosen.kind === "folder" ? (
						<Link
							to="/folder/$id"
							params={{ id: chosen.id }}
							className={buttonVariants({
								size: "sm",
								variant: "secondary",
								className:
									"mt-3 h-7! w-full rounded-full! bg-accent-soft! text-accent-text! no-underline",
							})}
						>
							Open folder
						</Link>
					) : (
						<Link
							to="/note/$id"
							params={{ id: chosen.id }}
							className={buttonVariants({
								size: "sm",
								variant: "secondary",
								className:
									"mt-3 h-7! w-full rounded-full! bg-accent-soft! text-accent-text! no-underline",
							})}
						>
							Open note
						</Link>
					)}
				</aside>
			)}
			<div className="absolute right-4 bottom-4 z-10 flex flex-col divide-y divide-separator/50 overflow-hidden rounded-xl bg-surface/90 p-0.5 shadow-md glass-rim backdrop-blur-xl">
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Zoom in"
					className="size-7! rounded-none!"
					disabled={zoom >= 3}
					onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
				>
					<PlusIcon className="size-4" />
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Zoom out"
					className="size-7! rounded-none!"
					disabled={zoom <= 0.5}
					onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
				>
					<MinusIcon className="size-4" />
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Fit graph"
					className="size-7! rounded-none!"
					onClick={resetView}
				>
					<ArrowExpandIcon className="size-4" />
				</Button>
			</div>
			{swarm && swarm.nodes.length > 0 && (
				<Text
					size="caption2"
					tone="secondary"
					className="absolute bottom-4 left-5"
				>
					{swarm.nodes.length} notes · {swarm.links.length} links
					{swarm.total > swarm.nodes.length
						? ` · showing ${swarm.nodes.length} of ${swarm.total}`
						: ""}
				</Text>
			)}
		</section>
	);
}
