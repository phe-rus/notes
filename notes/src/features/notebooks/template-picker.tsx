import { BookIcon } from "@passui/icons/book";
import { CalendarIcon } from "@passui/icons/calendar";
import { CheckListIcon } from "@passui/icons/check-list";
import { ClockIcon } from "@passui/icons/clock";
import { GlobeIcon } from "@passui/icons/globe";
import { HomeIcon } from "@passui/icons/home";
import { JournalIcon } from "@passui/icons/journal";
import { NoteIcon } from "@passui/icons/note";
import { StarIcon } from "@passui/icons/star";
import { WalletIcon } from "@passui/icons/wallet";
import { cn } from "@passui/react/cn";
import { SearchField } from "@passui/react/search-field";
import { Text } from "@passui/react/text";
import { useNavigate } from "@tanstack/react-router";
import { type ComponentType, useState } from "react";
import { messageOf } from "@/features/security/status";
import { previewOf } from "./note-text";
import { useArtifacts } from "./notebook";

type Choice = {
	value: string;
	label: string;
	description: string;
	group: string;
	Icon: ComponentType<{ className?: string }>;
	color: string;
};

const calm = "bg-fill text-label-secondary";
const green = "bg-success/10 text-success";
const accent = "bg-accent-soft text-accent-text";

export const BUILTIN_TEMPLATES: Choice[] = [
	{
		value: "builtin:blank",
		label: "Blank note",
		description: "Just write",
		group: "Start",
		Icon: NoteIcon,
		color: calm,
	},
	{
		value: "builtin:checklist",
		label: "Checklist",
		description: "Keep track of tasks",
		group: "Start",
		Icon: CheckListIcon,
		color: green,
	},
	{
		value: "builtin:shopping",
		label: "Shopping list",
		description: "Groceries and household",
		group: "Start",
		Icon: CheckListIcon,
		color: green,
	},
	{
		value: "builtin:weekly",
		label: "Weekly plan",
		description: "Top three and each day",
		group: "Plan",
		Icon: CalendarIcon,
		color: accent,
	},
	{
		value: "builtin:goals",
		label: "Goals",
		description: "This year and this month",
		group: "Plan",
		Icon: StarIcon,
		color: accent,
	},
	{
		value: "builtin:project",
		label: "Project plan",
		description: "Milestones, tasks, risks",
		group: "Plan",
		Icon: ClockIcon,
		color: accent,
	},
	{
		value: "builtin:meeting",
		label: "Meeting notes",
		description: "Agenda, notes, next steps",
		group: "Work",
		Icon: CalendarIcon,
		color: calm,
	},
	{
		value: "builtin:study",
		label: "Study notes",
		description: "Ideas, questions, summary",
		group: "Work",
		Icon: BookIcon,
		color: calm,
	},
	{
		value: "builtin:budget",
		label: "Monthly budget",
		description: "Income and spending tables",
		group: "Life",
		Icon: WalletIcon,
		color: green,
	},
	{
		value: "builtin:trip",
		label: "Trip plan",
		description: "Days, bookings, packing",
		group: "Life",
		Icon: GlobeIcon,
		color: accent,
	},
	{
		value: "builtin:recipe",
		label: "Recipe",
		description: "Ingredients and method",
		group: "Life",
		Icon: HomeIcon,
		color: accent,
	},
	{
		value: "builtin:journal",
		label: "Journal entry",
		description: "Feelings, the day, gratitude",
		group: "Life",
		Icon: JournalIcon,
		color: accent,
	},
];

function Card({
	choice,
	busy,
	onUse,
}: {
	choice: {
		label: string;
		description: string;
		Icon: Choice["Icon"];
		color: string;
	};
	busy: boolean;
	onUse: () => void;
}) {
	const { Icon } = choice;
	return (
		<button
			type="button"
			disabled={busy}
			onClick={onUse}
			className="group flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-separator/60 bg-paper p-4 text-start transition-[border-color,transform] hover:border-accent/50 active:scale-[0.985] disabled:opacity-60"
		>
			<span
				className={cn(
					"grid size-9 place-items-center rounded-xl",
					choice.color,
				)}
			>
				<Icon className="size-4.5" />
			</span>
			<span className="grid min-w-0 gap-0.5">
				<Text as="span" size="footnote" weight="semibold" className="truncate">
					{choice.label}
				</Text>
				<Text
					as="span"
					size="caption2"
					tone="secondary"
					className="line-clamp-2"
				>
					{choice.description}
				</Text>
			</span>
		</button>
	);
}

/** The Templates page: pick a use case and a new note starts from it. A plain new note is its own action. */
export function TemplatesPage() {
	const { artifacts, createFromTemplate } = useArtifacts();
	const navigate = useNavigate();
	const [query, setQuery] = useState("");
	const matches = (text: string) =>
		text.toLowerCase().includes(query.trim().toLowerCase());
	const saved = artifacts.filter(
		(note) => note.isTemplate && !note.sensitive && matches(note.name),
	);
	const groups = ["Start", "Plan", "Work", "Life"]
		.map((group) => ({
			group,
			items: BUILTIN_TEMPLATES.filter(
				(choice) =>
					choice.group === group &&
					choice.value !== "builtin:blank" &&
					(matches(choice.label) || matches(choice.description)),
			),
		}))
		.filter((entry) => entry.items.length > 0);

	const use = async (templateId: string) => {
		try {
			const item = await createFromTemplate.mutateAsync({
				templateId,
				parentId: null,
			});
			void navigate({ to: "/note/$id", params: { id: item.id } });
		} catch {
			/* The error shows under the search field. */
		}
	};

	return (
		<div className="mx-auto grid w-full max-w-3xl gap-6 px-5 pt-4 pb-12">
			<div className="grid gap-1">
				<Text size="callout" tone="secondary">
					Start from a ready-made page. Everything in it is yours to change.
				</Text>
			</div>
			<SearchField
				aria-label="Find a template"
				placeholder="Find a template…"
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				className="h-9! rounded-xl!"
			/>
			{createFromTemplate.isError && (
				<Text role="alert" size="caption" tone="danger">
					{messageOf(createFromTemplate.error)}
				</Text>
			)}
			{saved.length > 0 && (
				<section aria-label="Your templates" className="grid gap-3">
					<Text size="subheadline" weight="semibold">
						Yours
					</Text>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
						{saved.map((note) => (
							<Card
								key={note.id}
								busy={createFromTemplate.isPending}
								onUse={() => void use(note.id)}
								choice={{
									label: note.name,
									description: previewOf(note.text) || "Your starting point",
									Icon: NoteIcon,
									color: "bg-accent-soft text-accent-text",
								}}
							/>
						))}
					</div>
				</section>
			)}
			{groups.map(({ group, items }) => (
				<section key={group} aria-label={group} className="grid gap-3">
					<Text size="subheadline" weight="semibold">
						{
							{
								Start: "Lists",
								Plan: "Planning",
								Work: "Work and study",
								Life: "Everyday life",
							}[group]
						}
					</Text>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
						{items.map((choice) => (
							<Card
								key={choice.value}
								choice={choice}
								busy={createFromTemplate.isPending}
								onUse={() => void use(choice.value)}
							/>
						))}
					</div>
				</section>
			))}
			{groups.length === 0 && saved.length === 0 && (
				<Text size="caption" tone="secondary" className="py-6 text-center">
					No matching templates.
				</Text>
			)}
		</div>
	);
}
