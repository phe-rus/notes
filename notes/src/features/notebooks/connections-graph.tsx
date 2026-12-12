import { ArrowExpandIcon } from "@passui/icons/arrow-expand";
import { MinusIcon } from "@passui/icons/minus";
import { PlusIcon } from "@passui/icons/plus";
import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Empty, EmptyDescription, EmptyTitle } from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { messageOf } from "@/features/security/status";
import { formatAge } from "@/lib/format-age";
import { invokeCommand } from "@/lib/platform";
import { useGraphFilters } from "./graph-filters";
import { previewOf } from "./note-text";
import {
	ALL_NOTES_ID,
	type Artifact,
	GRAPH_QUERY_KEY,
	isWithin,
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

type Sim = {
	index: Map<string, number>;
	x: Float64Array;
	y: Float64Array;
	pinned: Uint8Array;
	cam: { x: number; y: number; z: number };
	target: { x: number; y: number; z: number };
	following: boolean;
	/** Keep the whole hive in view until the person moves the view themselves. */
	fit: boolean;
	focus: number;
	heat: (to: number) => void;
};

/** Every note as a small dot in one swarm: links and folders draw it together, filters dim the rest. */
export function ConnectionsGraph() {
	const { artifacts } = useArtifacts();
	const { query, tag, folder } = useGraphFilters();
	const [selected, setSelected] = useState<string | null>(null);
	const [hover, setHover] = useState<string | null>(null);
	const sim = useRef<Sim | null>(null);
	const nodeEls = useRef(new Map<string, HTMLElement>());
	const dotEls = useRef(new Map<string, HTMLElement>());
	const labelEls = useRef(new Map<string, HTMLElement>());
	const spotRef = useRef<string | null>(null);
	const pathEls = useRef(new Map<string, SVGPathElement>());
	const world = useRef<HTMLDivElement>(null);
	const pan = useRef<{ x: number; y: number; moved: boolean } | null>(null);
	const grab = useRef<{
		id: string;
		startX: number;
		startY: number;
		fromX: number;
		fromY: number;
		moved: boolean;
	} | null>(null);
	const graph = useQuery({
		queryKey: [GRAPH_QUERY_KEY],
		queryFn: () => invokeCommand<Graph>("note_graph"),
	});
	const data = graph.data;

	// With a folder chosen the graph is that folder alone (a book's mind map), not the whole notebook dimmed.
	const scope = useMemo(() => {
		if (!folder) return null;
		const byId = new Map(artifacts.map((a) => [a.id, a]));
		return new Set(
			artifacts
				.filter((a) => a.id === folder || isWithin(byId, folder, a.id))
				.map((a) => a.id),
		);
	}, [artifacts, folder]);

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
			.filter(
				(note) => note.id !== ALL_NOTES_ID && (!scope || scope.has(note.id)),
			)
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
		return {
			nodes,
			links,
			holds,
			degree,
			near,
			children,
			total: data.nodes.length,
		};
	}, [data, scope]);

	const filtering = Boolean(query || tag || folder);
	const matches = (note: Artifact) =>
		note.name.toLowerCase().includes(query.toLowerCase()) &&
		(!tag || note.tags.includes(tag)) &&
		(!scope || scope.has(note.id));
	const spotlight = hover ?? selected;
	const lit = (note: Artifact) => {
		if (spotlight)
			return note.id === spotlight || swarm?.near.get(spotlight)?.has(note.id);
		return !filtering || matches(note);
	};
	const resetView = () => {
		setSelected(null);
		const c = sim.current;
		if (!c) return;
		c.following = false;
		c.focus = -1;
		c.fit = true;
	};
	const zoomBy = (by: number) => {
		const c = sim.current;
		if (!c) return;
		c.fit = false;
		c.target.z = Math.max(0.3, Math.min(3, c.target.z + by));
	};
	spotRef.current = spotlight;
	const chosen = swarm?.nodes.find((note) => note.id === selected);

	// The graph builds itself: every dot starts at the seed and the forces push the hive open.
	// biome-ignore lint/correctness/useExhaustiveDependencies: the simulation restarts only when the notes change
	useEffect(() => {
		if (!swarm || swarm.nodes.length === 0) return;
		const ids = swarm.nodes.map((node) => node.id);
		const n = ids.length;
		const index = new Map(ids.map((id, i) => [id, i]));
		const x = new Float64Array(n);
		const y = new Float64Array(n);
		const vx = new Float64Array(n);
		const vy = new Float64Array(n);
		const pinned = new Uint8Array(n);
		ids.forEach((id, i) => {
			const angle = hash(id) * Math.PI * 2;
			x[i] = Math.cos(angle) * (12 + hash(`${id}r`) * 40);
			y[i] = Math.sin(angle) * (12 + hash(`${id}r`) * 40);
		});
		const springs: [number, number, number, number][] = [];
		for (const [a, b] of swarm.links) {
			const i = index.get(a);
			const j = index.get(b);
			if (i !== undefined && j !== undefined) springs.push([i, j, 90, 0.05]);
		}
		for (const [a, b] of swarm.holds) {
			const i = index.get(a);
			const j = index.get(b);
			if (i !== undefined && j !== undefined) springs.push([i, j, 46, 0.09]);
		}
		let alpha = 1;
		let frame = 0;
		let count = 0;
		const state: Sim = {
			index,
			x,
			y,
			pinned,
			cam: { x: 0, y: 0, z: 0.35 },
			target: { x: 0, y: 0, z: 0.9 },
			following: false,
			fit: true,
			focus: -1,
			heat: (to) => {
				alpha = Math.max(alpha, to);
			},
		};
		sim.current = state;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

		const priority = swarm.nodes
			.map((node) => ({
				id: node.id,
				rank:
					(node.kind === "folder" ? 1000 : 0) +
					(swarm.children.get(node.id) ?? 0) +
					(swarm.degree.get(node.id) ?? 0),
			}))
			.sort((a, b) => b.rank - a.rank)
			.map((entry) => entry.id);
		// A name that would sit on a more important one stays hidden, so labels never pile up.
		const declutter = () => {
			const placed: [number, number, number, number][] = [];
			const order = spotRef.current
				? [spotRef.current, ...priority.filter((id) => id !== spotRef.current)]
				: priority;
			for (const id of order) {
				const el = labelEls.current.get(id);
				const i = index.get(id);
				if (!el || i === undefined) continue;
				const w = el.offsetWidth + 6;
				const box: [number, number, number, number] = [
					x[i] - w / 2,
					y[i] + 4,
					x[i] + w / 2,
					y[i] + 24,
				];
				const clash =
					id !== spotRef.current &&
					placed.some(
						([l, t, r, b]) =>
							box[0] < r && box[2] > l && box[1] < b && box[3] > t,
					);
				el.style.visibility = clash ? "hidden" : "visible";
				if (!clash) placed.push(box);
			}
		};

		const draw = () => {
			if (count % 8 === 0) declutter();
			ids.forEach((id, i) => {
				const el = nodeEls.current.get(id);
				if (el) el.style.transform = `translate(${x[i]}px, ${y[i]}px)`;
			});
			for (const [key, el] of pathEls.current) {
				const [from, to] = key.slice(2).split(":");
				const i = index.get(from);
				const j = index.get(to);
				if (i === undefined || j === undefined) continue;
				const mx = (x[i] + x[j]) / 2 + (y[j] - y[i]) * 0.08;
				const my = (y[i] + y[j]) / 2 - (x[j] - x[i]) * 0.08;
				el.setAttribute("d", `M${x[i]} ${y[i]} Q${mx} ${my} ${x[j]} ${y[j]}`);
			}
			const w = world.current;
			if (w)
				w.style.transform = `scale(${state.cam.z}) translate(${-state.cam.x}px, ${-state.cam.y}px)`;
		};

		const tick = () => {
			frame = requestAnimationFrame(tick);
			count++;
			const awake = alpha > 0.021;
			if (awake) {
				alpha *= reduced ? 0.9 : 0.994;
				const fx = new Float64Array(n);
				const fy = new Float64Array(n);
				for (let i = 0; i < n; i++) {
					for (let j = i + 1; j < n; j++) {
						const dx = x[i] - x[j] || 0.01;
						const dy = y[i] - y[j] || 0.01;
						const d2 = dx * dx + dy * dy + 1;
						const d = Math.sqrt(d2);
						const push = Math.min(2400 / d2, 6);
						fx[i] += (dx / d) * push;
						fy[i] += (dy / d) * push;
						fx[j] -= (dx / d) * push;
						fy[j] -= (dy / d) * push;
					}
				}
				for (const [i, j, length, k] of springs) {
					const near = state.focus === i || state.focus === j;
					const dx = x[j] - x[i];
					const dy = y[j] - y[i];
					const d = Math.sqrt(dx * dx + dy * dy) + 0.01;
					const pull =
						(d - (near ? length * 0.7 : length)) * (near ? k * 2.2 : k);
					fx[i] += (dx / d) * pull;
					fy[i] += (dy / d) * pull;
					fx[j] -= (dx / d) * pull;
					fy[j] -= (dy / d) * pull;
				}
				for (let i = 0; i < n; i++) {
					fx[i] -= x[i] * 0.012;
					fy[i] -= y[i] * 0.02;
					if (pinned[i]) {
						vx[i] = 0;
						vy[i] = 0;
						continue;
					}
					vx[i] = Math.max(-12, Math.min(12, (vx[i] + fx[i] * alpha) * 0.86));
					vy[i] = Math.max(-12, Math.min(12, (vy[i] + fy[i] * alpha) * 0.86));
					x[i] += vx[i];
					y[i] += vy[i];
				}
			}
			if (state.fit && !state.following && count % 6 === 0) {
				const view = world.current?.parentElement?.parentElement;
				let minX = Infinity;
				let maxX = -Infinity;
				let minY = Infinity;
				let maxY = -Infinity;
				for (let i = 0; i < n; i++) {
					minX = Math.min(minX, x[i]);
					maxX = Math.max(maxX, x[i]);
					minY = Math.min(minY, y[i]);
					maxY = Math.max(maxY, y[i]);
				}
				if (view && view.clientWidth > 0) {
					state.target.x = (minX + maxX) / 2;
					state.target.y = (minY + maxY) / 2;
					state.target.z = Math.max(
						0.3,
						Math.min(
							1.2,
							(view.clientWidth - 120) / (maxX - minX + 1),
							(view.clientHeight - 160) / (maxY - minY + 1),
						),
					);
				}
			}
			if (state.following && state.focus >= 0) {
				state.target.x = x[state.focus];
				state.target.y = y[state.focus];
			}
			const ease = reduced ? 1 : 0.1;
			state.cam.x += (state.target.x - state.cam.x) * ease;
			state.cam.y += (state.target.y - state.cam.y) * ease;
			state.cam.z += (state.target.z - state.cam.z) * ease;
			draw();
		};
		draw();
		tick();

		if (!reduced) {
			ids.forEach((id, rank) => {
				dotEls.current.get(id)?.animate(
					[
						{ opacity: 0, transform: "scale(0)" },
						{ opacity: 1, transform: "scale(1)" },
					],
					{
						duration: 520,
						delay: Math.min(rank * 9, 900),
						easing: "cubic-bezier(.2,1.4,.4,1)",
						fill: "backwards",
					},
				);
			});
			for (const el of pathEls.current.values())
				el.animate([{ opacity: 0 }, { opacity: 1 }], {
					duration: 700,
					delay: 500,
					fill: "backwards",
				});
		}
		return () => {
			cancelAnimationFrame(frame);
			sim.current = null;
		};
	}, [swarm]);

	// Choosing a dot makes it the centre: the view follows it and its neighbours gather close.
	useEffect(() => {
		const c = sim.current;
		if (!c) return;
		if (selected && c.index.has(selected)) {
			c.focus = c.index.get(selected) ?? -1;
			c.following = true;
			c.fit = false;
			c.target.z = 1.3;
			c.heat(0.5);
		} else {
			c.focus = -1;
			c.following = false;
			c.heat(0.25);
		}
	}, [selected]);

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
						pan.current = { x: event.clientX, y: event.clientY, moved: false };
						event.currentTarget.setPointerCapture(event.pointerId);
					}}
					onPointerMove={(event) => {
						const c = sim.current;
						const p = pan.current;
						if (!c || !p) return;
						const dx = event.clientX - p.x;
						const dy = event.clientY - p.y;
						if (Math.abs(dx) + Math.abs(dy) < 1) return;
						c.following = false;
						c.fit = false;
						c.cam.x -= dx / c.cam.z;
						c.cam.y -= dy / c.cam.z;
						c.target.x = c.cam.x;
						c.target.y = c.cam.y;
						pan.current = { x: event.clientX, y: event.clientY, moved: true };
					}}
					onPointerUp={() => {
						// A press on empty space that never moved lets go of the selection.
						if (pan.current && !pan.current.moved && selected) resetView();
						pan.current = null;
					}}
					onPointerCancel={() => {
						pan.current = null;
					}}
					onWheel={(event) => zoomBy(-event.deltaY * 0.0015)}
				>
					<div className="absolute top-1/2 left-1/2 size-0">
						<div
							ref={world}
							className="absolute top-0 left-0 size-0 origin-top-left"
						>
							<svg
								aria-hidden
								className="pointer-events-none absolute top-0 left-0 size-px overflow-visible"
							>
								{[...swarm.holds, ...swarm.links].map(([from, to], index) => {
									const isLink = index >= swarm.holds.length;
									const key = `${isLink ? "l" : "c"}:${from}:${to}`;
									const on =
										!spotlight || from === spotlight || to === spotlight;
									return (
										<path
											key={key}
											ref={(el) => {
												if (el) pathEls.current.set(key, el);
												else pathEls.current.delete(key);
											}}
											fill="none"
											vectorEffect="non-scaling-stroke"
											strokeWidth={isLink ? 1.2 : 0.8}
											className={cn(
												"transition-opacity duration-300",
												isLink
													? "stroke-accent/45"
													: "stroke-label-tertiary/40",
												!on && "opacity-15",
											)}
										/>
									);
								})}
							</svg>
							{swarm.nodes.map((note) => {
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
									<div
										key={note.id}
										ref={(el) => {
											if (el) nodeEls.current.set(note.id, el);
											else nodeEls.current.delete(note.id);
										}}
										className="absolute top-0 left-0 size-0"
									>
										<button
											type="button"
											aria-label={note.name}
											aria-pressed={note.id === selected}
											onClick={(event) => {
												if (event.detail === 0) setSelected(note.id);
											}}
											onPointerDown={(event) => {
												const c = sim.current;
												const i = c?.index.get(note.id);
												if (!c || i === undefined) return;
												grab.current = {
													id: note.id,
													startX: event.clientX,
													startY: event.clientY,
													fromX: c.x[i],
													fromY: c.y[i],
													moved: false,
												};
												event.currentTarget.setPointerCapture(event.pointerId);
											}}
											onPointerMove={(event) => {
												const g = grab.current;
												const c = sim.current;
												if (!g || !c || g.id !== note.id) return;
												const i = c.index.get(note.id);
												if (i === undefined) return;
												const dx = event.clientX - g.startX;
												const dy = event.clientY - g.startY;
												if (!g.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
												g.moved = true;
												c.pinned[i] = 1;
												c.x[i] = g.fromX + dx / c.cam.z;
												c.y[i] = g.fromY + dy / c.cam.z;
												c.heat(0.35);
											}}
											onPointerUp={() => {
												const g = grab.current;
												const c = sim.current;
												grab.current = null;
												const i = c?.index.get(note.id);
												if (c && i !== undefined) c.pinned[i] = 0;
												if (g && !g.moved) setSelected(note.id);
											}}
											onPointerEnter={() => setHover(note.id)}
											onPointerLeave={() => setHover(null)}
											onFocus={() => setHover(note.id)}
											onBlur={() => setHover(null)}
											className={cn(
												"group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-none border-0 bg-transparent p-1.5 outline-none transition-opacity duration-300",
												!on && "opacity-20",
											)}
										>
											<span
												ref={(el) => {
													if (el) dotEls.current.set(note.id, el);
													else dotEls.current.delete(note.id);
												}}
												className={cn(
													"block rounded-full ring-2 ring-paper transition-[scale,background-color] duration-200 group-hover:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent",
													isFolder ? "bg-accent" : "bg-label-tertiary",
													!isFolder && links > 0 && "bg-accent/60",
													note.id === selected &&
														"scale-150 bg-accent outline-2 outline-offset-2 outline-accent",
												)}
												style={{ width: size, height: size }}
											/>
											{named && (
												<span
													ref={(el) => {
														if (el) labelEls.current.set(note.id, el);
														else labelEls.current.delete(note.id);
													}}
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
									</div>
								);
							})}
						</div>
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
					onClick={() => zoomBy(0.25)}
				>
					<PlusIcon className="size-4" />
				</Button>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label="Zoom out"
					className="size-7! rounded-none!"
					onClick={() => zoomBy(-0.25)}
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
