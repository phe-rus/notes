import { ChartIcon } from "@passui/icons/chart";
import { GridIcon } from "@passui/icons/grid";
import { LockIcon } from "@passui/icons/lock";
import { NoteIcon } from "@passui/icons/note";
import { cn } from "@passui/react/cn";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ComponentType } from "react";
import { invokeCommand } from "@/lib/platform";
import { type Artifact, refreshNotebook, useArtifacts } from "./notebook";

type Start = {
	label: string;
	hint: string;
	Icon: ComponentType<{ className?: string }>;
	/** A built-in template to start from; none means the note stays plain, or is locked. */
	template?: string;
	locked?: boolean;
	tint: string;
};

const STARTS: Start[] = [
	{
		label: "Note",
		hint: "Plain writing",
		Icon: NoteIcon,
		tint: "bg-fill-secondary text-label-secondary",
	},
	{
		label: "Budget",
		hint: "Sheet template",
		Icon: ChartIcon,
		template: "builtin:budget",
		tint: "bg-green-500/15 text-green-700",
	},
	{
		label: "Sheet",
		hint: "Tables, budgets",
		Icon: GridIcon,
		template: "builtin:spreadsheet",
		tint: "bg-emerald-500/15 text-emerald-700",
	},
	{
		label: "Pass",
		hint: "Secrets",
		Icon: LockIcon,
		locked: true,
		tint: "bg-blue-500/15 text-blue-700",
	},
];

/**
 * What a new, empty note can become, as the phone's empty-note board draws it.
 * Note stays as it is; the rest start the same note from a template, or lock it.
 */
export function NoteStartAs({ note }: { note: Artifact }) {
	const { createFromTemplate, setSensitive } = useArtifacts();
	const navigate = useNavigate();
	const client = useQueryClient();

	async function start(choice: Start) {
		if (choice.locked) {
			await setSensitive.mutateAsync({ id: note.id, sensitive: true });
			return;
		}
		if (!choice.template) return;
		const made = await createFromTemplate.mutateAsync({
			templateId: choice.template,
			parentId: note.parentId,
		});
		await navigate({ to: "/note/$id", params: { id: made.id } });
		// The empty note it replaces is not kept.
		await invokeCommand("erase_artifact", { args: { id: note.id } });
		await refreshNotebook(client);
	}

	return (
		<div className="mt-3 grid gap-2 font-sans md:hidden">
			<span className="font-semibold text-footnote text-label-secondary">
				Start as
			</span>
			<div className="grid grid-cols-4 gap-2">
				{STARTS.map((choice) => (
					<button
						key={choice.label}
						type="button"
						className={cn(
							"flex flex-col items-center gap-0.5 rounded-2xl border border-separator/60 bg-paper px-1 py-2 text-center",
							choice.label === "Note" && "border-accent",
						)}
						onClick={() => void start(choice)}
					>
						<span
							className={cn(
								"grid size-8 place-items-center rounded-full",
								choice.tint,
							)}
						>
							<choice.Icon className="size-4" />
						</span>
						<span className="font-semibold text-footnote text-label">
							{choice.label}
						</span>
						<span className="text-[10px] text-label-secondary leading-tight">
							{choice.hint}
						</span>
					</button>
				))}
			</div>
		</div>
	);
}
