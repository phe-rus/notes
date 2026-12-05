import { cn } from "@passui/react/cn";
import {
	type Artifact,
	budgetOf,
	countdownOf,
	gridOf,
	totalsOf,
} from "@/features/notebooks/notebook";

/**
 * What a note adds up to, above its page: how much is left in a budget, how
 * many days until the day. It reads the saved text, so it follows the note
 * a moment after you stop typing.
 */
export function NoteSummary({ note }: { note: Artifact }) {
	const budget = budgetOf(note.text);
	if (budget) {
		const share = Math.min(1, budget.spent / budget.income);

		return (
			<section
				aria-label="Budget summary"
				className="mb-3 grid gap-3 rounded-3xl bg-surface p-5 shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)]"
			>
				<div className="flex items-end justify-between gap-4">
					<div>
						<span className="block font-sans text-4xl font-semibold tabular-nums leading-none text-ink">
							{budget.left.toLocaleString("en-US")}
						</span>
						<span className="text-footnote text-label-secondary">
							left to spend
						</span>
					</div>
					<span className="text-end text-footnote tabular-nums text-label-secondary">
						{budget.spent.toLocaleString("en-US")} of{" "}
						{budget.income.toLocaleString("en-US")} spent
					</span>
				</div>
				<div className="h-2 overflow-hidden rounded-full bg-fill">
					<div
						className={cn(
							"h-full rounded-full transition-[width] duration-500",
							budget.left < 0 ? "bg-danger" : "bg-accent",
						)}
						style={{ width: `${share * 100}%` }}
					/>
				</div>
				<ul className="grid gap-2">
					{budget.top.map((row) => (
						<li key={row.label} className="grid gap-1">
							<span className="flex justify-between text-footnote">
								<span>{row.label}</span>
								<span className="tabular-nums text-ink">
									{row.amount.toLocaleString("en-US")}
								</span>
							</span>
							<span
								className="h-1 rounded-full bg-accent/35"
								style={{ width: `${row.share * 100}%` }}
							/>
						</li>
					))}
				</ul>
			</section>
		);
	}

	const countdown = countdownOf(note.name, note.text, Date.now());
	if (countdown) {
		const { days, date, open, done } = countdown;
		const total = open + done;

		return (
			<section
				aria-label="Countdown"
				className="mb-3 flex items-center gap-4 rounded-3xl bg-surface p-5 shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)]"
			>
				<span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent/12 font-sans text-accent">
					<span className="grid text-center leading-none">
						<span className="text-caption2 font-semibold uppercase">
							{date.toLocaleDateString("en-US", { month: "short" })}
						</span>
						<span className="text-title2 font-bold">{date.getDate()}</span>
					</span>
				</span>
				<div className="grid min-w-0 flex-1 gap-1.5">
					<span className="font-sans text-title2 font-semibold leading-none text-ink">
						{days === 0
							? "Today"
							: days < 0
								? `${-days} days ago`
								: `${days} ${days === 1 ? "day" : "days"} to go`}
					</span>
					{total > 0 && (
						<>
							<span className="text-footnote text-label-secondary">
								{done} of {total} done
							</span>
							<span className="flex gap-1">
								{Array.from({ length: total }, (_, i) => (
									<span
										key={i}
										className={cn(
											"h-1.5 flex-1 rounded-full",
											i < done ? "bg-accent" : "bg-fill",
										)}
									/>
								))}
							</span>
						</>
					)}
				</div>
			</section>
		);
	}

	const totals = totalsOf(gridOf(note.text) ?? []);
	if (totals.length > 0) {
		const show = (n: number, decimals: number) =>
			n.toLocaleString("en-US", {
				minimumFractionDigits: decimals,
				maximumFractionDigits: decimals,
			});

		return (
			<section
				aria-label="Column totals"
				className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-px overflow-hidden rounded-3xl bg-separator/60 shadow-[inset_0_0_0_0.5px_var(--color-glass-rim)]"
			>
				{totals.map((column) => (
					<div key={column.label} className="grid gap-0.5 bg-surface p-4">
						<span className="text-caption text-label-secondary">
							{column.label}
						</span>
						<span className="font-sans text-title3 font-semibold tabular-nums leading-tight text-ink">
							{show(column.sum, column.decimals)}
						</span>
						<span className="text-caption2 tabular-nums text-label-tertiary">
							avg {show(column.average, Math.max(column.decimals, 1))}
						</span>
					</div>
				))}
			</section>
		);
	}

	return null;
}
