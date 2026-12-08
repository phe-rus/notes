import { cn } from "@passui/react/cn";
import { useEffect, useRef } from "react";
import type { HistoryCursor, VersionSummary } from "./history";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const COLORS = [
	"text-accent",
	"text-sky-600 dark:text-sky-400",
	"text-success",
	"text-warning",
];

type Props = {
	root: HTMLDivElement | null;
	versions: VersionSummary[];
	cursor: HistoryCursor | undefined;
	selected: string | null;
};

/** Draws stored parent connections through the timeline's measured row positions. */
export function HistoryGraph({ root, versions, cursor, selected }: Props) {
	const svg = useRef<SVGSVGElement>(null);
	// The graph follows DOM geometry as version actions and comparisons expand.
	useEffect(() => {
		const element = svg.current;
		if (!root || !element) return;
		const branches = [
			...new Set([
				"",
				...versions
					.slice()
					.reverse()
					.map((version) => version.history?.branchId ?? ""),
				cursor?.branchId ?? "",
			]),
		];
		const laneOf = (branch: string) => branches.indexOf(branch);
		const xOf = (lane: number) =>
			14 + lane * Math.min(14, 28 / Math.max(1, branches.length - 1));
		const nodes = [
			{
				id: "current",
				parent: cursor?.parentId ?? versions[0]?.id ?? null,
				branch: cursor?.branchId ?? "",
			},
			...versions.map((version, index) => ({
				id: version.id,
				parent: version.history
					? version.history.parentId
					: (versions[index + 1]?.id ?? null),
				branch: version.history?.branchId ?? "",
			})),
		];
		const draw = () => {
			const top = root.getBoundingClientRect().top;
			const points = new Map(
				Array.from(
					root.querySelectorAll<HTMLElement>("[data-history-node]"),
				).map((row) => {
					const rect = row.getBoundingClientRect();
					return [
						row.dataset.historyNode,
						rect.top - top + rect.height / 2,
					] as const;
				}),
			);
			element.setAttribute("height", String(root.offsetHeight));
			element.replaceChildren();
			for (const node of nodes) {
				const y = points.get(node.id);
				if (y === undefined) continue;
				const lane = laneOf(node.branch);
				const x = xOf(lane);
				const color = COLORS[lane % COLORS.length];
				const parent = nodes.find((candidate) => candidate.id === node.parent);
				const parentY = parent && points.get(parent.id);
				if (parent && parentY !== undefined) {
					const parentX = xOf(laneOf(parent.branch));
					const bend = Math.min(12, Math.abs(parentY - y) / 2);
					const direction = parentY > y ? 1 : -1;
					const path = document.createElementNS(SVG_NAMESPACE, "path");
					path.setAttribute(
						"d",
						x === parentX
							? `M${x} ${y}V${parentY}`
							: `M${x} ${y}V${parentY - direction * bend}C${x} ${parentY} ${parentX} ${parentY - direction * bend} ${parentX} ${parentY}`,
					);
					path.setAttribute("class", cn(color, "fill-none stroke-current"));
					path.setAttribute("stroke-width", "1.5");
					path.setAttribute("stroke-linecap", "round");
					path.setAttribute("opacity", "0.7");
					element.prepend(path);
				}
				const circle = document.createElementNS(SVG_NAMESPACE, "circle");
				circle.setAttribute("cx", String(x));
				circle.setAttribute("cy", String(y));
				circle.setAttribute("r", node.id === "current" ? "4.5" : "4");
				circle.setAttribute(
					"class",
					cn(
						color,
						node.id === "current"
							? "fill-surface stroke-current"
							: "fill-current stroke-surface",
					),
				);
				circle.setAttribute("stroke-width", "2");
				element.append(circle);
				if (node.id === selected) {
					const ring = circle.cloneNode();
					if (ring instanceof SVGElement) {
						ring.setAttribute("r", "7");
						ring.setAttribute("class", cn(color, "fill-none stroke-current"));
						ring.setAttribute("opacity", "0.3");
						element.append(ring);
					}
				}
			}
		};
		const observer = new ResizeObserver(draw);
		observer.observe(root);
		draw();
		return () => observer.disconnect();
	}, [root, versions, cursor, selected]);
	return (
		<svg
			ref={svg}
			width="52"
			aria-hidden
			className="pointer-events-none absolute inset-s-0 top-0 z-10 overflow-visible"
		/>
	);
}
