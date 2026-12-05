import { TAG_PILL, tagHue } from "@notables/kernel/utils/tag-hue";
import { CheckIcon } from "@passui/icons/check";
import { FolderIcon } from "@passui/icons/folder";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import {
	type Artifact,
	type Budget,
	budgetOf,
	type Countdown,
	countdownOf,
	gridOf,
	previewLines,
	type Secrets,
	secretsOf,
	tagsOf,
} from "@/features/notebooks/notebook";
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
								"truncate px-1 py-0.5 text-[0.625rem] leading-tight",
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

/** One note in the gallery: a small page showing its start, then its name, time and folder. */
export function NotebookNoteCard({ artifact, where, showTags }: Props) {
	const { id, name, text, updatedAt } = artifact;
	const budget = budgetOf(text);
	const countdown = budget ? null : countdownOf(name, text, Date.now());
	const secrets = budget || countdown ? null : secretsOf(name, text);
	const grid = budget || countdown || secrets ? null : gridOf(text);

	return (
		<Link
			to="/note/$id"
			params={{ id }}
			className="group grid min-w-0 content-start justify-items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
		>
			<div
				aria-hidden
				className="squircle h-33 w-full overflow-hidden bg-surface px-3 pt-3 font-serif text-caption2 leading-snug text-label-secondary shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)] transition-shadow [--squircle-radius:0.625rem] group-hover:shadow-[inset_0_0_0_1px_var(--color-accent)]"
			>
				<span className="mb-1 block truncate font-semibold text-ink">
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
					<ul className="grid gap-0.5 [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]">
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
								<span
									className={cn(
										"truncate",
										line.kind === "heading" && "font-semibold",
									)}
								>
									{line.text}
								</span>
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
			<Text
				as="span"
				size="footnote"
				weight="medium"
				truncate
				className="mt-1 max-w-full"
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
					{tagsOf(artifact.text).map((tag) => (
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
