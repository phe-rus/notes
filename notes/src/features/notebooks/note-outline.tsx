import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { PlusIcon } from "@passui/icons/plus";
import { Badge } from "@passui/react/badge";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import type { OutlineHeading } from "./history";
import { noteHeadingInserters } from "./note-lifecycle";
import { type Artifact, refreshNotebook } from "./notebook";

type Props = {
	note: Artifact;
	headings: OutlineHeading[];
	onClose: () => void;
};

/** The live heading hierarchy, with navigation and a saved word goal. */
export function NoteOutline({ note, headings, onClose }: Props) {
	const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
	const storedGoal = Number(note.props["notables:word-goal"]) || 0;
	const [goal, setGoal] = useState(storedGoal ? String(storedGoal) : "");
	const client = useQueryClient();
	const save = useMutation({
		mutationFn: (value: number | null) =>
			invokeCommand("set_word_goal", {
				args: { id: note.id, words: value },
			}),
		onSuccess: () => refreshNotebook(client),
	});
	const parents: number[] = [];
	const rows = headings.map((heading, index) => {
		while (
			parents.length &&
			headings[parents[parents.length - 1]].level >= heading.level
		)
			parents.pop();
		const ancestors = [...parents];
		parents.push(index);
		return {
			heading,
			index,
			ancestors,
			children: (headings[index + 1]?.level ?? 0) > heading.level,
		};
	});
	const visible = rows.filter(
		(row) => !row.ancestors.some((parent) => collapsed.has(parent)),
	);
	const branches = rows.filter((row) => row.children);
	const allCollapsed =
		branches.length > 0 && branches.every((row) => collapsed.has(row.index));
	const words = headings[0]?.level === 1 ? headings[0].words : note.words;
	return (
		<div className="flex flex-col gap-2">
			<nav
				aria-label="Note outline"
				className="max-h-64 overflow-y-auto rounded-md bg-surface glass-rim"
			>
				{headings.length === 0 && (
					<Text size="caption" tone="secondary" className="px-3 py-3">
						Add a heading to give your note structure.
					</Text>
				)}
				{visible.map(({ heading, index, ancestors, children }, row) => {
					const depth = ancestors.length;
					return (
						<div
							key={index}
							className={cn(
								"flex h-7 items-center gap-1 pe-2",
								heading.current && "bg-accent/5",
							)}
						>
							<svg
								aria-hidden
								width={24 + depth * 12}
								height="28"
								className="shrink-0 overflow-visible"
							>
								{ancestors.map((parent, lane) => (
									<path
										key={parent}
										d={`M${12 + lane * 12} 0V28`}
										className="stroke-accent/25"
										fill="none"
									/>
								))}
								{depth > 0 && (
									<path
										d={`M${depth * 12} 0V8Q${depth * 12} 14 ${depth * 12 + 6} 14H${depth * 12 + 12}`}
										className="stroke-accent/50"
										fill="none"
									/>
								)}
								{children && !collapsed.has(index) && (
									<path
										d={`M${12 + depth * 12} 14V28`}
										className="stroke-accent/25"
									/>
								)}
								{row === 0 && depth === 0 && visible.length > 1 && (
									<path d="M12 14V28" className="stroke-accent/25" />
								)}
								<circle
									cx={12 + depth * 12}
									cy="14"
									r="3"
									className={
										heading.words
											? "fill-accent"
											: "fill-surface stroke-label-tertiary"
									}
								/>
								{heading.current && (
									<circle
										cx={12 + depth * 12}
										cy="14"
										r="6"
										className="fill-none stroke-accent/40"
									/>
								)}
							</svg>
							{children && (
								<Button
									variant="ghost"
									size="icon-xs"
									className="size-4! shrink-0 rounded!"
									aria-label={`${collapsed.has(index) ? "Expand" : "Collapse"} ${heading.title}`}
									aria-expanded={!collapsed.has(index)}
									onClick={() =>
										setCollapsed((previous) => {
											const next = new Set(previous);
											if (next.has(index)) next.delete(index);
											else next.add(index);
											return next;
										})
									}
								>
									<ChevronRightIcon
										className={cn(
											"size-3!",
											!collapsed.has(index) && "rotate-90",
										)}
									/>
								</Button>
							)}
							<Button
								variant="ghost"
								size="xs"
								className="h-7! min-w-0 flex-1 justify-start! gap-1 rounded-none! px-0! font-normal!"
								aria-current={heading.current ? "location" : undefined}
								title={heading.title}
								onClick={() => {
									onClose();
									heading.element.scrollIntoView({
										block: "start",
										behavior: "smooth",
									});
								}}
							>
								<Text
									as="span"
									size="caption"
									weight={depth === 0 ? "semibold" : "normal"}
									className="min-w-0 truncate"
									tone={heading.words ? undefined : "secondary"}
								>
									{heading.title}
								</Text>
								{heading.current && (
									<Badge className="rounded! px-1! py-0! text-caption2! bg-accent-soft! text-accent-text!">
										Here
									</Badge>
								)}
							</Button>
							<Text
								as="span"
								size="caption2"
								tone="secondary"
								className="shrink-0 tabular-nums"
							>
								{heading.words ? `${heading.words} w` : "Empty"}
							</Text>
						</div>
					);
				})}
			</nav>
			<div className="flex flex-col gap-1.5 rounded-md bg-surface p-2 glass-rim">
				<div className="flex items-center justify-between gap-2">
					<Text size="caption" weight="medium">
						Word goal
					</Text>
					<Text size="caption2" tone="secondary" className="tabular-nums">
						{words.toLocaleString()}
						{storedGoal ? ` of ${storedGoal.toLocaleString()}` : " words"}
					</Text>
				</div>
				{storedGoal > 0 && (
					<div
						role="progressbar"
						aria-label="Word goal"
						aria-valuemin={0}
						aria-valuemax={storedGoal}
						aria-valuenow={Math.min(words, storedGoal)}
						className="h-1 overflow-hidden rounded bg-fill"
					>
						<div
							className="h-full bg-accent"
							style={{ width: `${Math.min(100, (words / storedGoal) * 100)}%` }}
						/>
					</div>
				)}
				<form
					className="flex gap-1.5"
					onSubmit={(event) => {
						event.preventDefault();
						const value = goal === "" ? null : Number(goal);
						if (value === null || (Number.isSafeInteger(value) && value > 0))
							save.mutate(value);
					}}
				>
					<Input
						aria-label="Word goal"
						type="number"
						min="1"
						max="4294967295"
						step="1"
						placeholder="Set a word goal"
						className="h-6! min-w-0 rounded-lg! text-caption!"
						value={goal}
						onChange={(event) => setGoal(event.target.value)}
						disabled={save.isPending}
					/>
					<Button
						type="submit"
						size="xs"
						variant="secondary"
						className="details-compact-action h-6! rounded-lg!"
						disabled={save.isPending}
					>
						{save.isPending ? "Saving…" : "Save"}
					</Button>
				</form>
				{save.error && (
					<Text role="alert" size="caption2" tone="danger">
						{messageOf(save.error)}
					</Text>
				)}
			</div>
			<div className="flex gap-1.5">
				<Button
					size="xs"
					variant="secondary"
					className="details-compact-action h-6! flex-1 rounded-md!"
					onClick={() => {
						onClose();
						requestAnimationFrame(() => noteHeadingInserters.get(note.id)?.());
					}}
				>
					<PlusIcon className="size-3!" />
					Add heading
				</Button>
				<Button
					size="xs"
					variant="ghost"
					className="details-compact-action h-6! flex-1 rounded-md!"
					disabled={branches.length === 0}
					onClick={() =>
						setCollapsed(
							allCollapsed
								? new Set()
								: new Set(branches.map((row) => row.index)),
						)
					}
				>
					{allCollapsed ? "Expand all" : "Collapse all"}
				</Button>
			</div>
		</div>
	);
}
