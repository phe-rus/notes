import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { historyLines } from "./history";

export function VersionChanges({
	added,
	removed,
}: {
	added: number;
	removed: number;
}) {
	const total = added + removed;
	const additions = total ? Math.round((added / total) * 5) : 0;
	return (
		<div
			title={`${added} added words, ${removed} removed words compared with the saved version`}
			className="ms-auto flex items-center gap-1.5 tabular-nums"
		>
			<Text as="span" size="caption2" tone="success">
				+{added}
			</Text>
			<Text as="span" size="caption2" tone="danger">
				−{removed}
			</Text>
			<span aria-hidden className="flex gap-0.5">
				{[0, 1, 2, 3, 4].map((index) => (
					<span
						key={index}
						className={cn(
							"size-1 rounded-xs",
							total === 0
								? "bg-fill"
								: index < additions
									? "bg-success"
									: "bg-danger",
						)}
					/>
				))}
			</span>
		</div>
	);
}

export function VersionComparison({
	current,
	previous,
}: {
	current: string;
	previous: string;
}) {
	return (
		<section
			className="mt-3 flex flex-col gap-3"
			aria-label="Version comparison"
		>
			{[
				{
					title: "Selected version",
					lines: historyLines(current, previous),
					tone: "danger",
				},
				{
					title: "Current draft",
					lines: historyLines(previous, current),
					tone: "success",
				},
			].map(({ title, lines, tone }) => (
				<section key={title}>
					<Text as="h3" size="caption" weight="semibold">
						{title}
					</Text>
					<div className="mt-1 whitespace-pre-wrap wrap-break-word">
						{lines.map((line, index) => (
							<Text
								key={`${index}:${line.text}`}
								size="caption"
								tone={
									line.changed
										? tone === "danger"
											? "danger"
											: "success"
										: "secondary"
								}
								className={
									line.changed ? "border-s-2 border-current ps-2" : undefined
								}
							>
								{line.text || "\u00a0"}
							</Text>
						))}
					</div>
				</section>
			))}
		</section>
	);
}
