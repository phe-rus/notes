import { CalendarIcon } from "@passui/icons/calendar";
import { CheckListIcon } from "@passui/icons/check-list";
import { NoteIcon } from "@passui/icons/note";
import { PlusIcon } from "@passui/icons/plus";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@passui/react/dialog";
import { SearchField } from "@passui/react/search-field";
import { SidebarMenuButton } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { messageOf } from "@/features/security/status";
import { previewOf } from "./note-text";
import { useArtifacts } from "./notebook";

export const BUILTIN_TEMPLATES = [
	{
		value: "builtin:blank",
		label: "Blank note",
		description: "Just write",
		Icon: NoteIcon,
		color: "bg-fill text-label-secondary",
	},
	{
		value: "builtin:checklist",
		label: "Checklist",
		description: "Keep track",
		Icon: CheckListIcon,
		color: "bg-success/10 text-success",
	},
	{
		value: "builtin:meeting",
		label: "Meeting notes",
		description: "Agenda & notes",
		Icon: CalendarIcon,
		color: "bg-accent-soft text-accent-text",
	},
];

/** The template board, using only templates the notebook can actually create. */
export function TemplatePicker({
	parentId = null,
}: {
	parentId?: string | null;
}) {
	const { artifacts, createFromTemplate } = useArtifacts();
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState("builtin:blank");
	const matches = (label: string) =>
		label.toLowerCase().includes(query.toLowerCase());
	const builtins = BUILTIN_TEMPLATES.filter((choice) => matches(choice.label));
	const saved = artifacts.filter(
		(note) => note.isTemplate && !note.sensitive && matches(note.name),
	);
	const selectedLabel =
		BUILTIN_TEMPLATES.find((choice) => choice.value === selected)?.label ??
		artifacts.find((note) => note.id === selected)?.name;
	const create = async () => {
		try {
			const item = await createFromTemplate.mutateAsync({
				templateId: selected,
				parentId,
			});
			setOpen(false);
			void navigate({ to: "/note/$id", params: { id: item.id } });
		} catch {
			/* The mutation keeps its error in the picker. */
		}
	};
	return (
		<Dialog
			open={open}
			onOpenChange={({ open }) => {
				if (!createFromTemplate.isPending) setOpen(open);
			}}
		>
			<SidebarMenuButton
				size="sm"
				render={<button type="button" />}
				className="text-start"
				icon={<NoteIcon className="size-4" />}
				onClick={() => {
					setQuery("");
					setSelected("builtin:blank");
					createFromTemplate.reset();
					setOpen(true);
				}}
			>
				Templates
			</SidebarMenuButton>
			<DialogContent className="w-md! max-w-[calc(100vw-2rem)]! gap-4! rounded-2xl! p-5!">
				<DialogHeader className="gap-1!">
					<DialogTitle>New note</DialogTitle>
					<DialogDescription>
						Choose a starting point. Make it your own.
					</DialogDescription>
				</DialogHeader>
				<SearchField
					aria-label="Find a template"
					placeholder="Find a template…"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					className="h-8! rounded-lg!"
				/>
				<div className="flex max-h-[min(24rem,55vh)] flex-col gap-4 overflow-y-auto p-0.5">
					{builtins.length > 0 && (
						<div className="grid grid-cols-3 gap-2">
							{builtins.map(({ value, label, description, Icon, color }) => (
								<Button
									key={value}
									variant="ghost"
									aria-pressed={selected === value}
									disabled={createFromTemplate.isPending}
									className={cn(
										"h-auto! min-w-0 flex-col! gap-1! whitespace-normal! rounded-xl! border border-separator/60 bg-paper! px-2! py-4! text-center! font-normal! transition-[border-color,box-shadow]",
										selected === value
											? "border-accent! ring-1 ring-accent shadow-sm"
											: "hover:border-accent/40",
									)}
									onClick={() => setSelected(value)}
								>
									<span
										className={cn(
											"mb-2 grid size-11 place-items-center rounded-full",
											color,
										)}
									>
										<Icon className="size-5" />
									</span>
									<Text as="span" size="footnote" weight="semibold">
										{label}
									</Text>
									<Text as="span" size="caption2" tone="secondary">
										{description}
									</Text>
								</Button>
							))}
						</div>
					)}
					{saved.length > 0 && (
						<section aria-label="Your templates" className="grid gap-2">
							<Text size="caption" tone="secondary" weight="medium">
								Your templates
							</Text>
							<div className="grid grid-cols-2 gap-2">
								{saved.map((note) => (
									<Button
										key={note.id}
										variant="ghost"
										aria-pressed={selected === note.id}
										disabled={createFromTemplate.isPending}
										className={cn(
											"h-auto! min-w-0 flex-col! items-start! gap-1! whitespace-normal! rounded-xl! border border-separator/60 bg-paper! p-3! text-start! font-normal!",
											selected === note.id &&
												"border-accent! ring-1 ring-accent",
										)}
										onClick={() => setSelected(note.id)}
									>
										<NoteIcon className="mb-1 size-4 text-accent" />
										<Text
											as="span"
											size="footnote"
											weight="medium"
											className="max-w-full truncate"
										>
											{note.name}
										</Text>
										<Text
											as="span"
											size="caption2"
											tone="secondary"
											className="line-clamp-2"
										>
											{previewOf(note.text) || "Your starting point"}
										</Text>
									</Button>
								))}
							</div>
						</section>
					)}
					{builtins.length === 0 && saved.length === 0 && (
						<Text size="caption" tone="secondary" className="py-6 text-center">
							No matching templates.
						</Text>
					)}
				</div>
				{createFromTemplate.isError && (
					<Text role="alert" size="caption" tone="danger">
						{messageOf(createFromTemplate.error)}
					</Text>
				)}
				<div className="flex items-center justify-between gap-3 border-t border-separator/50 pt-3">
					<Text size="caption2" tone="secondary" className="min-w-0 truncate">
						{selectedLabel ? `${selectedLabel} selected` : "Choose a template"}
					</Text>
					<Button
						size="sm"
						className="shrink-0 rounded-full! px-4!"
						disabled={createFromTemplate.isPending || !selectedLabel}
						onClick={() => void create()}
					>
						<PlusIcon className="size-3.5" />
						{createFromTemplate.isPending ? "Creating…" : "Create note"}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
