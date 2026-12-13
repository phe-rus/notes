import { IconButton } from "@notables/kernel/components/icon-button";
import { AlarmIcon } from "@passui/icons/alarm";
import { CalendarIcon } from "@passui/icons/calendar";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { GiftIcon } from "@passui/icons/gift";
import { GlobeIcon } from "@passui/icons/globe";
import { SidebarIcon } from "@passui/icons/sidebar";
import { SunIcon } from "@passui/icons/sun";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { Popover, PopoverContent, PopoverTrigger } from "@passui/react/popover";
import { RadioGroup, RadioGroupItem } from "@passui/react/radio-group";
import { Text } from "@passui/react/text";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
	calendarControls,
	setCalendar,
	useCalendar,
} from "@/features/notebooks/calendar-state";
import { dayIn, timeIn, withoutWhen } from "@/features/notebooks/dates";
import {
	holidayCountries,
	setHolidayCountry,
	useHolidayCountry,
} from "@/features/notebooks/holidays";
import { useArtifacts } from "@/features/notebooks/notebook";

const textNode = (value: string) => ({
	type: "text",
	text: value,
	detail: 0,
	format: 0,
	mode: "normal",
	style: "",
	version: 1,
});
const block = (type: string, extra: object, children: unknown[]) => ({
	type,
	children,
	direction: "ltr",
	format: "",
	indent: 0,
	version: 1,
	...extra,
});

/** The kinds of thing quick add can write: how the typed words become the line. */
const KINDS = [
	{
		id: "plan",
		label: "Plan",
		Icon: CalendarIcon,
		hint: "Lunch with Grace tomorrow 12:30",
		wrap: (t: string) => t,
	},
	{
		id: "reminder",
		label: "Reminder",
		Icon: AlarmIcon,
		hint: "Call the bank Friday 9:00",
		wrap: (t: string) =>
			/^remind/i.test(t)
				? t
				: `Remind me to ${t.charAt(0).toLowerCase()}${t.slice(1)}`,
	},
	{
		id: "birthday",
		label: "Birthday",
		Icon: GiftIcon,
		hint: "Grace 3 Mar",
		wrap: (t: string) => `🎂 ${/birthday/i.test(t) ? t : `${t}'s birthday`}`,
	},
	{
		id: "trip",
		label: "Trip",
		Icon: SunIcon,
		hint: "Kampala 20 Dec",
		wrap: (t: string) => (/^trip\b/i.test(t) ? t : `Trip: ${t}`),
	},
] as const;

/** "Lunch with Grace tomorrow 12:30" becomes a note with one dated to-do, in a Calendar folder. */
export function QuickAdd({
	picked,
	time,
	close,
}: {
	picked: number;
	/** A time chosen by clicking the grid, "14:30"; typed times win. */
	time?: string;
	close: () => void;
}) {
	const { artifacts, create, updateBody } = useArtifacts();
	const navigate = useNavigate();
	const [text, setText] = useState("");
	const [busy, setBusy] = useState(false);
	const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("plan");
	const chosen = KINDS.find((k) => k.id === kind) ?? KINDS[0];

	const add = async () => {
		const typed = text.trim();
		if (!typed || busy) return;
		setBusy(true);
		try {
			const when = dayIn(typed, Date.now()) ?? picked;
			const date = new Date(when).toLocaleDateString("en-GB", {
				day: "numeric",
				month: "short",
				year: "numeric",
			});
			// The words without their when become the title; the day is written out after them,
			// because "tomorrow" would mean something else tomorrow.
			const title = chosen.wrap(withoutWhen(typed) || typed);
			const at = timeIn(typed) ?? time;
			const line = `${title}${at ? ` ${at}` : ""} ${date}`;
			const folder =
				artifacts.find(
					(a) => a.kind === "folder" && a.name === "Calendar" && !a.parentId,
				) ??
				(await create.mutateAsync({
					name: "Calendar",
					kind: "folder",
					parentId: null,
				}));
			const note = await create.mutateAsync({
				name: title,
				kind: "file",
				parentId: folder.id,
			});
			const body = {
				root: block("root", {}, [
					block("heading", { tag: "h1" }, [textNode(title)]),
					block("list", { listType: "check", start: 1, tag: "ul" }, [
						block("listitem", { checked: false, value: 1 }, [textNode(line)]),
					]),
				]),
			};
			await updateBody.mutateAsync({
				id: note.id,
				body: JSON.stringify(body),
				text: `${title}\n- [ ] ${line}`,
			});
			setText("");
			close();
			void navigate({ to: "/upcoming" });
		} finally {
			setBusy(false);
		}
	};

	return (
		<form
			className="grid gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				void add();
			}}
		>
			<Text size="subheadline" weight="semibold">
				New event{time ? ` at ${time}` : ""}
			</Text>
			<Input
				autoFocus
				aria-label="New event"
				placeholder={chosen.hint}
				value={text}
				onChange={(event) => setText(event.target.value)}
			/>
			<RadioGroup
				aria-label="Kind"
				value={kind}
				onValueChange={(value) => {
					const choice = KINDS.find(({ id }) => id === value);
					if (choice) setKind(choice.id);
				}}
				className="flex gap-1"
			>
				{KINDS.map(({ id, label, Icon }) => (
					<RadioGroupItem
						key={id}
						value={id}
						bare
						aria-label={label}
						title={label}
						className={cn(
							"grid size-8 place-items-center rounded-full text-label-secondary hover:bg-fill/60 [&_svg]:size-4",
							id === kind && "bg-accent/12 text-accent-text",
						)}
					>
						<Icon />
					</RadioGroupItem>
				))}
			</RadioGroup>
		</form>
	);
}

/** Today, the month arrows and New event, in the page header like the other screens' tools. */
/** Which country's public holidays the calendar marks. */
function HolidayPicker() {
	const country = useHolidayCountry();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [countries, setCountries] = useState<{ code: string; name: string }[]>(
		[],
	);
	useEffect(() => {
		if (open && countries.length === 0)
			void holidayCountries().then(setCountries);
	}, [open, countries.length]);
	const shown = countries.filter((c) =>
		c.name.toLowerCase().includes(query.trim().toLowerCase()),
	);

	return (
		<Popover
			placement="bottom-end"
			open={open}
			onOpenChange={(details) => setOpen(details.open)}
		>
			<PopoverTrigger
				render={
					<IconButton
						label="Holidays"
						aria-pressed={country !== null}
						className={country ? "text-accent-text" : undefined}
					/>
				}
			>
				<GlobeIcon />
			</PopoverTrigger>
			<PopoverContent className="grid w-72! max-w-[calc(100vw-2rem)] gap-2 rounded-lg! p-3! [--squircle-radius:0.5rem]!">
				<Input
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Search countries"
				/>
				<div className="grid max-h-64 gap-0.5 overflow-y-auto">
					<button
						type="button"
						onClick={() => setHolidayCountry(null)}
						className="rounded-md px-2 py-1.5 text-start text-subheadline hover:bg-fill/60"
					>
						<Text as="span" size="subheadline">
							No holidays {country === null && "✓"}
						</Text>
					</button>
					{shown.map((c) => (
						<button
							type="button"
							key={c.code}
							onClick={() => {
								setHolidayCountry(c.code);
								setOpen(false);
							}}
							className="rounded-md px-2 py-1.5 text-start hover:bg-fill/60"
						>
							<Text as="span" size="subheadline">
								{c.name} {country === c.code && "✓"}
							</Text>
						</button>
					))}
				</div>
			</PopoverContent>
		</Popover>
	);
}

export function CalendarHeaderTools() {
	const { selected, view, panel } = useCalendar();
	const [open, setOpen] = useState(false);

	return (
		<>
			{view === "month" && (
				<IconButton
					className="max-md:hidden"
					label={panel ? "Hide day panel" : "Show day panel"}
					aria-pressed={panel}
					onClick={() => setCalendar({ panel: !panel })}
				>
					<SidebarIcon className="-scale-x-100" />
				</IconButton>
			)}
			<button
				type="button"
				onClick={() => calendarControls.today()}
				className="shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-subheadline font-medium text-accent-text transition-colors hover:bg-fill/60 max-md:px-1.5"
			>
				Today
			</button>
			{view !== "years" && (
				<>
					<IconButton
						label={`Previous ${{ month: "month", year: "year", week: "week", day: "day", years: "year" }[view]}`}
						onClick={() => calendarControls.step(-1)}
					>
						<ChevronLeftIcon />
					</IconButton>
					<IconButton
						label={`Next ${{ month: "month", year: "year", week: "week", day: "day", years: "year" }[view]}`}
						onClick={() => calendarControls.step(1)}
					>
						<ChevronRightIcon />
					</IconButton>
				</>
			)}
			<HolidayPicker />
			<Popover
				placement="bottom-end"
				open={open}
				onOpenChange={(details) => setOpen(details.open)}
			>
				<PopoverTrigger
					render={
						<button
							type="button"
							aria-label="New event"
							className="grid size-8 place-items-center rounded-full text-accent-text hover:bg-fill/60"
						/>
					}
				>
					<span className="text-xl leading-none">+</span>
				</PopoverTrigger>
				<PopoverContent className="grid w-80! max-w-[calc(100vw-2rem)] gap-2 rounded-lg! p-3! [--squircle-radius:0.5rem]!">
					<QuickAdd
						picked={selected ?? Date.now()}
						close={() => setOpen(false)}
					/>
				</PopoverContent>
			</Popover>
		</>
	);
}
