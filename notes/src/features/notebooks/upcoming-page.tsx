import { AlarmIcon } from "@passui/icons/alarm";
import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { cn } from "@passui/react/cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import {
	type Dated,
	type OpenTask,
	upcomingOf,
} from "@/features/notebooks/dates";
import { useArtifacts } from "@/features/notebooks/notebook";

const DAY = 86_400_000;

/** A dated item, or a to-do with no day. */
type Row = OpenTask & Partial<Dated>;

/** "Today", "Tomorrow", "Fri 13 Dec", or how long ago it was. */
export function whenLabel(day: number, now: number) {
	const date = new Date(now);
	const today = new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	).getTime();
	const diff = Math.round((day - today) / DAY);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	if (diff === -1) return "Yesterday";
	if (diff < 0) return `${-diff} days ago`;

	return new Date(day).toLocaleDateString("en-US", {
		weekday: "short",
		day: "numeric",
		month: "short",
	});
}

/** The count the sidebar shows: what is late or due today. */
export function useDueCount() {
	const { artifacts } = useArtifacts();
	const { overdue, today } = upcomingOf(artifacts, Date.now());

	return overdue.length + today.length;
}

/** Everything in the notebook that has a day on it, nearest first. */
export function UpcomingPage() {
	const { artifacts } = useArtifacts();
	const now = Date.now();
	const upcoming = upcomingOf(artifacts, now);
	const groups: [string, Row[], boolean][] = [
		["Overdue", upcoming.overdue, true],
		["Today", upcoming.today, false],
		["This week", upcoming.week, false],
		["Later", upcoming.later, false],
		["To do", upcoming.open.slice(0, 40), false],
	];
	const empty = groups.every(([, items]) => items.length === 0);

	return (
		<section
			aria-label="Upcoming"
			className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-4 pb-10"
		>
			{empty ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing coming up</EmptyTitle>
						<EmptyDescription>
							Write a day in a to-do, like “- [ ] Call the printer Friday” or
							“Pay rent 28 Dec”, or give a table a Due column. It shows up here.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				groups.map(([title, items, late]) =>
					items.length === 0 ? null : (
						<div key={title} className="grid w-full gap-2">
							<Text
								as="h2"
								size="caption"
								weight="medium"
								tone={late ? undefined : "secondary"}
								className={cn("px-1", late && "text-danger")}
							>
								{title}
							</Text>
							<ul
								className="m-0 grid w-full list-none gap-2 p-0"
								aria-label={title}
							>
								{items.map((item) => (
									<li key={item.key}>
										<Link
											to="/note/$id"
											params={{ id: item.noteId }}
											className="flex min-w-0 items-center gap-3 squircle rounded-xl bg-fill/40 py-2.5 ps-3 pe-3 [--squircle-radius:0.75rem] hover:bg-fill/60"
										>
											<span
												className={cn(
													"grid size-9 shrink-0 place-items-center rounded-lg",
													late
														? "bg-danger/12 text-danger"
														: "bg-accent/12 text-accent",
												)}
											>
												{late ? (
													<AlarmIcon className="size-4.5" aria-hidden />
												) : (
													<CalendarCheckIcon className="size-4.5" aria-hidden />
												)}
											</span>
											<div className="flex min-w-0 grow flex-col">
												<Text
													as="span"
													size="subheadline"
													weight="medium"
													truncate
													dir="auto"
												>
													{item.label}
												</Text>
												<Text
													as="span"
													size="caption"
													tone="secondary"
													truncate
												>
													{item.noteName}
												</Text>
											</div>
											<Text
												as="span"
												size="caption"
												tone={late ? undefined : "secondary"}
												className={cn(
													"shrink-0 tabular-nums",
													late && "text-danger",
												)}
											>
												{item.day === undefined ? "" : whenLabel(item.day, now)}
												{item.time ? ` · ${item.time}` : ""}
											</Text>
										</Link>
									</li>
								))}
							</ul>
						</div>
					),
				)
			)}
		</section>
	);
}
