import { ClockIcon } from "@passui/icons/clock";
import { cn } from "@passui/react/cn";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { current, heading, row } from "@/features/notebooks/notebook-styles";
import { formatAge } from "@/lib/format-age";

type Props = { notebook: Notebook; active: boolean };

/** The last few notes you opened, so you can jump back to them. */
export function NotebookRecent({ notebook, active }: Props) {
	const { recent, selectedId } = notebook;

	return (
		<section
			className={cn(
				"grid gap-2",
				!active && "max-md:hidden",
				recent.length === 0 && "md:hidden",
			)}
		>
			<h2 className={heading}>Recent</h2>
			<ul className={cn("flex min-w-0 flex-col gap-0.5")}>
				{recent.map(({ artifact, at }) => (
					<li key={artifact.id}>
						<button
							type="button"
							aria-current={selectedId === artifact.id || undefined}
							onClick={() => notebook.select(artifact.id)}
							className={cn(row, "px-2", selectedId === artifact.id && current)}
						>
							<ClockIcon
								aria-hidden
								className={cn("size-4 shrink-0 max-md:size-6")}
							/>
							<span className={cn("grow truncate")}>{artifact.name}</span>
							<span
								className={cn(
									"shrink-0 text-caption2 text-label-tertiary tabular-nums",
								)}
							>
								{formatAge(at, Date.now())}
							</span>
						</button>
					</li>
				))}
			</ul>
			{recent.length === 0 && (
				<p className={cn("px-2 text-subheadline text-label-secondary")}>
					Things you open show up here.
				</p>
			)}
		</section>
	);
}
