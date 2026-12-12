import { TAG_PILL, tagHue } from "@notables/kernel/utils/tag-hue";
import { CheckIcon } from "@passui/icons/check";
import { FolderIcon } from "@passui/icons/folder";
import { LockIcon } from "@passui/icons/lock";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import {
	type Budget,
	budgetOf,
	type Countdown,
	countdownOf,
	gridOf,
	previewLines,
	type Secrets,
	secretsOf,
} from "@/features/notebooks/note-text";
import type { Artifact } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

type Props = {
	artifact: Artifact;
	/** The folder it sits in. */
	where: string | undefined;
	/** Show the note's tags under it (the All Tags page). */
	showTags?: boolean;
};

/** A budget note on its card: what is left, how much of the income is spent, where it goes. */
function BudgetFace({ budget }: { budget: Budget }) {
	const spentShare = Math.min(1, budget.spent / budget.income);

	return (
		<div className="grid gap-1.5">
			<div>
				<span className="block font-sans text-title3 font-semibold tabular-nums text-ink leading-none">
					{budget.left.toLocaleString("en-US")}
				</span>
				<span className="text-caption2 text-label-tertiary">left to spend</span>
			</div>
			<div className="h-1.5 overflow-hidden rounded-full bg-fill">
				<div
					className={cn(
						"h-full rounded-full",
						budget.left < 0 ? "bg-danger" : "bg-accent",
					)}
					style={{ width: `${spentShare * 100}%` }}
				/>
			</div>
			<ul className="grid gap-1">
				{budget.top.map((row) => (
					<li key={row.label} className="grid gap-0.5">
						<span className="flex justify-between gap-2">
							<span className="truncate">{row.label}</span>
							<span className="tabular-nums text-ink">
								{row.amount.toLocaleString("en-US")}
							</span>
						</span>
						<span
							className="h-0.5 rounded-full bg-accent/35"
							style={{ width: `${row.share * 100}%` }}
						/>
					</li>
				))}
			</ul>
		</div>
	);
}

/** A dated note: days to go, the day itself, and how much of the list is done. */
function CountdownFace({ countdown }: { countdown: Countdown }) {
	const { days, date, open, done } = countdown;
	const total = open + done;

	return (
		<div className="grid gap-1.5">
			<div>
				<span className="block font-sans text-title3 font-semibold tabular-nums text-ink leading-none">
					{days === 0 ? "Today" : days < 0 ? `${-days} days ago` : days}
				</span>
				<span className="text-caption2 text-label-tertiary">
					{days > 0 ? (days === 1 ? "day to go" : "days to go") : ""}
				</span>
			</div>
			<span className="flex items-center gap-1.5">
				<span className="grid size-7 place-items-center rounded-lg bg-accent/12 font-sans leading-none text-accent">
					<span className="grid text-center">
						<span className="text-[0.5rem] font-semibold uppercase">
							{date.toLocaleDateString("en-US", { month: "short" })}
						</span>
						<span className="text-caption font-bold">{date.getDate()}</span>
					</span>
				</span>
				{total > 0 && (
					<span className="text-caption2">
						{done} of {total} done
					</span>
				)}
			</span>
			{total > 0 && (
				<span className="flex gap-0.5">
					{Array.from({ length: total }, (_, i) => (
						<span
							key={i}
							className={cn(
								"h-1 flex-1 rounded-full",
								i < done ? "bg-accent" : "bg-fill",
							)}
						/>
					))}
				</span>
			)}
		</div>
	);
}

/** A note of logins: labels and plain details show, every secret is dots. */
function SecretsFace({ secrets }: { secrets: Secrets }) {
	return (
		<ul className="grid gap-1">
			{secrets.rows.map((row) => (
				<li key={row.label} className="flex items-center justify-between gap-2">
					<span className="truncate text-label-tertiary">{row.label}</span>
					{row.value === null ? (
						<span
							aria-hidden
							className="shrink-0 font-sans tracking-widest text-ink"
						>
							••••••
						</span>
					) : (
						<span className="truncate text-ink">{row.value}</span>
					)}
				</li>
			))}
		</ul>
	);
}

/** A note that is a grid: its first rows and columns, as a small sheet. */
function GridFace({ rows }: { rows: string[][] }) {
	const shown = rows.slice(0, 6).map((row) => row.slice(0, 3));

	return (
		<div className="overflow-hidden rounded-md shadow-[0_0_0_0.5px_var(--color-separator)]">
			{shown.map((row, r) => (
				<div
					key={r}
					className={cn(
						"grid grid-cols-3 divide-x divide-separator/60 font-sans",
						r === 0
							? "bg-accent/12 font-semibold text-ink"
							: "border-t border-separator/60",
					)}
				>
					{row.map((cell, i) => (
						<span
							key={i}
							className={cn(
								"min-w-0 truncate px-1 py-0.5 text-[0.5625rem] leading-tight",
								i > 0 &&
									/^[-+]?[$€£]?[\d.,]+$/.test(cell) &&
									"text-end tabular-nums",
							)}
						>
							{cell}
						</span>
					))}
				</div>
			))}
		</div>
	);
}

/**
 * Sheets that peek out of a folder: one size and one top edge for every folder, so a note's
 * page always starts at the same place. Only the sideways fan and the tilt differ by slot.
 */
const PEEK_WIDTH = 54;
const FOLDER_PEEKS = [
	{ left: 6, tilt: -3 },
	{ left: 22, tilt: 2 },
	{ left: 40, tilt: 4 },
	{ left: 14, tilt: -2 },
];

/** The Assets folder-peek composition, populated with actual notebook contents. */
export function NotebookFolderCard({
	artifact,
	contents,
}: Props & { contents: Artifact[] }) {
	return (
		<Link
			to="/folder/$id"
			params={{ id: artifact.id }}
			title={artifact.name}
			aria-label={artifact.name}
			className="group grid grid-cols-1 min-w-0 content-start justify-items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
		>
			<div
				aria-hidden
				className="relative mx-auto h-[87px] w-full max-w-26 origin-bottom max-md:[zoom:0.8] transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transform-none"
			>
				<span className="absolute inset-x-0 top-[11px] bottom-0 rounded-lg bg-accent/85 shadow" />
				{contents
					.filter((item) => item.kind === "file" && !item.sensitive)
					.slice(0, 4)
					.reverse()
					.map((item, reverseIndex, previews) => {
						const peek = FOLDER_PEEKS[previews.length - 1 - reverseIndex];
						const scale = ((PEEK_WIDTH / 100) * 104) / 200;
						return (
							<div
								key={item.id}
								className="absolute z-5 origin-bottom overflow-hidden rounded-sm bg-surface shadow-sm rotate-[var(--peek-tilt)] transition-[rotate,translate,box-shadow] duration-300 ease-standard group-hover:-translate-y-1 group-hover:rotate-[calc(var(--peek-tilt)*1.6)] group-hover:shadow-md group-focus-visible:-translate-y-1 group-focus-visible:rotate-[calc(var(--peek-tilt)*1.6)] motion-reduce:transition-none motion-reduce:translate-none"
								style={
									{
										"--peek-tilt": `${peek.tilt}deg`,
										left: `${peek.left}%`,
										bottom: "50px",
										width: `${PEEK_WIDTH}%`,
										height: `${scale * 132}px`,
										transitionDelay: `${reverseIndex * 25}ms`,
									} as CSSProperties
								}
							>
								<div
									className="w-50 origin-top-left"
									style={{
										transform: `scale(${scale})`,
									}}
								>
									<NotePreview artifact={item} />
								</div>
							</div>
						);
					})}
				<span className="absolute inset-x-0 top-[19px] bottom-0 z-10 rounded-lg bg-accent shadow" />
			</div>
			<Text
				as="span"
				size="footnote"
				weight="medium"
				dir="auto"
				className="mt-1 min-w-0 max-w-full text-center line-clamp-2 [overflow-wrap:anywhere]"
			>
				{artifact.name}
			</Text>
		</Link>
	);
}

/** One note in the gallery: a small page showing its start, then its name, time and folder. */
export function NotebookNoteCard({ artifact, where, showTags }: Props) {
	const { id, name, updatedAt } = artifact;

	return (
		<Link
			to="/note/$id"
			params={{ id }}
			title={name}
			aria-label={name}
			className="group grid grid-cols-1 min-w-0 content-start justify-items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
		>
			{/* One preview size everywhere a note shows as a card, so the same note never looks bigger on another page. */}
			<div className="relative mx-auto h-[87px] w-33 min-w-0 max-md:[zoom:0.8]">
				<div className="absolute bottom-0 left-0 w-50 origin-bottom-left scale-[0.66]">
					<NotePreview artifact={artifact} />
				</div>
			</div>

			<Text
				as="span"
				size="footnote"
				weight="medium"
				truncate
				dir="auto"
				className="mt-1 min-w-0 max-w-full"
			>
				{name}
			</Text>
			<Text as="span" size="caption" tone="secondary">
				{formatWhen(updatedAt, Date.now())}
			</Text>
			{where && (
				<span className="flex max-w-full items-center gap-1">
					<FolderIcon
						className="size-3 shrink-0 fill-accent text-accent"
						aria-hidden
					/>
					<Text as="span" size="caption" tone="secondary" truncate>
						{where}
					</Text>
				</span>
			)}
			{showTags && (
				<span className="mt-1 flex max-w-full flex-wrap justify-center gap-1">
					{artifact.tags.map((tag) => (
						<span
							key={tag}
							className={cn(
								TAG_PILL,
								"rounded-full px-1.5 py-[3px] text-[0.625rem] leading-none shadow-none!",
							)}
							style={{ "--tag-hue": tagHue(tag) } as React.CSSProperties}
						>
							{tag}
						</span>
					))}
				</span>
			)}
		</Link>
	);
}

/** A template in the gallery: the same small page and caption as a note, and a press starts a note from it. */
export function TemplateCard({
	name,
	text,
	description,
	busy,
	label,
	onUse,
}: {
	name: string;
	text: string;
	description?: string;
	busy: boolean;
	/** What a screen reader says; defaults to starting a note from it. */
	label?: string;
	onUse: () => void;
}) {
	return (
		<button
			type="button"
			title={name}
			aria-label={label ?? `New note from ${name}`}
			disabled={busy}
			onClick={onUse}
			className="group grid grid-cols-1 min-w-0 content-start justify-items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent/70 disabled:opacity-60"
		>
			<div className="relative mx-auto h-[106px] w-33 max-md:h-[82px] max-md:w-25 min-w-0">
				<div className="absolute bottom-0 left-0 w-50 origin-bottom-left scale-[0.66] max-md:scale-[0.5]">
					<NotePreview artifact={{ name, text, sensitive: false }} tall />
				</div>
			</div>
			<Text
				as="span"
				size="caption"
				weight="medium"
				truncate
				dir="auto"
				className="mt-1.5 min-w-0 max-w-full"
			>
				{name}
			</Text>
			{description && (
				<Text
					as="span"
					size="caption"
					tone="secondary"
					truncate
					className="max-w-full"
				>
					{description}
				</Text>
			)}
		</button>
	);
}

/** Render the same note design before scaling it into a thumbnail. */
export function NotePreview({
	artifact,
	tall = false,
}: {
	artifact: Pick<Artifact, "name" | "text" | "sensitive">;
	/** A taller page, for the template thumbnails. */
	tall?: boolean;
}) {
	if (artifact.sensitive) {
		return (
			<div
				aria-hidden
				className="squircle grid h-33 w-full place-content-center justify-items-center gap-2 bg-surface text-label-secondary shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)] [--squircle-radius:0.625rem]"
			>
				<LockIcon className="size-5" />
				<Text size="caption">Sensitive note</Text>
			</div>
		);
	}
	const { name, text } = artifact;
	const budget = budgetOf(text);
	const countdown = budget ? null : countdownOf(name, text, Date.now());
	const secrets = budget || countdown ? null : secretsOf(name, text);
	const grid = budget || countdown || secrets ? null : gridOf(text);
	return (
		<div
			aria-hidden
			className={cn(
				"squircle w-full overflow-hidden bg-surface px-3.5 pt-3.5 font-serif text-caption2 leading-snug text-label-secondary shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)] transition-shadow [--squircle-radius:0.625rem] group-hover:shadow-[inset_0_0_0_1px_var(--color-accent)]",
				tall
					? "h-40 [mask-image:linear-gradient(to_bottom,#000_80%,transparent)]"
					: "h-33",
			)}
		>
			<span className="mb-1.5 block truncate font-semibold text-ink">
				{name}
			</span>
			{budget ? (
				<BudgetFace budget={budget} />
			) : countdown ? (
				<CountdownFace countdown={countdown} />
			) : secrets ? (
				<SecretsFace secrets={secrets} />
			) : grid ? (
				<GridFace rows={grid} />
			) : (
				<ul className="m-0 grid list-none gap-1 p-0 [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]">
					{previewLines(text).map((line, index) => (
						<li
							key={index}
							className={cn(
								"flex min-w-0 items-start gap-1.5",
								line.kind === "heading" && "mt-0.5 font-semibold text-ink",
								line.kind === "check" &&
									line.done &&
									"text-label-tertiary line-through",
							)}
						>
							{line.kind === "check" && (
								<span
									className={cn(
										"mt-px grid size-2.5 shrink-0 place-items-center rounded-full border",
										line.done
											? "border-accent bg-accent text-white"
											: "border-label-tertiary",
									)}
								>
									{line.done && <CheckIcon className="size-2" />}
								</span>
							)}
							{line.kind === "bullet" && !line.amount && (
								<span className="mt-1 size-1 shrink-0 rounded-full bg-label-tertiary" />
							)}
							{line.text ? (
								<span
									className={cn(
										"truncate",
										line.kind === "heading" && "font-semibold",
									)}
								>
									{line.text}
								</span>
							) : (
								<span className="mt-1 h-1 w-14 rounded-full bg-separator/70" />
							)}
							{line.amount && (
								<span className="ms-auto shrink-0 ps-2 tabular-nums text-ink">
									{line.amount}
								</span>
							)}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
