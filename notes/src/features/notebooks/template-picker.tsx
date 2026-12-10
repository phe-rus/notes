import { Text } from "@passui/react/text";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import { previewOf } from "./note-text";
import { useArtifacts } from "./notebook";
import { TemplateCard } from "./notebook-note-card";

/** The templates a notebook always has, for the default-template choice in Settings. */
export const BUILTIN_TEMPLATES = [
	{ value: "builtin:blank", label: "Blank note" },
	{ value: "builtin:spreadsheet", label: "Spreadsheet" },
	{ value: "builtin:checklist", label: "Checklist" },
	{ value: "builtin:shopping", label: "Shopping list" },
	{ value: "builtin:weekly", label: "Weekly plan" },
	{ value: "builtin:goals", label: "Goals" },
	{ value: "builtin:project", label: "Project plan" },
	{ value: "builtin:meeting", label: "Meeting notes" },
	{ value: "builtin:study", label: "Study notes" },
	{ value: "builtin:budget", label: "Monthly budget" },
	{ value: "builtin:trip", label: "Trip plan" },
	{ value: "builtin:recipe", label: "Recipe" },
	{ value: "builtin:journal", label: "Journal entry" },
	{ value: "builtin:minutes", label: "Meeting minutes" },
	{ value: "builtin:bills", label: "Bills and payments" },
	{ value: "builtin:debts", label: "Who owes who" },
	{ value: "builtin:client", label: "Client file" },
	{ value: "builtin:jobcard", label: "Job card" },
	{ value: "builtin:stock", label: "Stock list" },
	{ value: "builtin:sales", label: "Daily sales" },
	{ value: "builtin:scorecard", label: "Interview scorecard" },
	{ value: "builtin:leave", label: "Leave tracker" },
	{ value: "builtin:fieldlog", label: "Interview log" },
	{ value: "builtin:chapter", label: "Chapter" },
	{ value: "builtin:storyboard", label: "Storyboard" },
	{ value: "builtin:character", label: "Character sheet" },
	{ value: "builtin:homework", label: "Homework" },
	{ value: "builtin:occurrence", label: "Occurrence book" },
];

const builtinsQuery = queryOptions({
	queryKey: ["builtin-templates"],
	staleTime: Number.POSITIVE_INFINITY,
	queryFn: async () =>
		z
			.array(z.object({ id: z.string(), name: z.string(), text: z.string() }))
			.parse(await invokeCommand("builtin_templates")),
});

/** The Templates page: the same cards as the gallery; pressing one starts a note from it. */
export function TemplatesPage() {
	const { artifacts, createFromTemplate } = useArtifacts();
	const { data: builtins = [] } = useQuery(builtinsQuery);
	const navigate = useNavigate();
	const mine = artifacts.filter((note) => note.isTemplate && !note.sensitive);
	const ready = builtins;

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
	const grid =
		"grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6";

	return (
		<div className="grid gap-6 px-5 pt-4 pb-10">
			{createFromTemplate.isError && (
				<Text role="alert" size="caption" tone="danger">
					{messageOf(createFromTemplate.error)}
				</Text>
			)}
			{mine.length > 0 && (
				<section aria-label="Your templates" className="grid gap-3">
					<Text size="footnote" tone="secondary" weight="medium">
						Yours
					</Text>
					<div className={grid}>
						{mine.map((note) => (
							<TemplateCard
								key={note.id}
								name={note.name}
								text={note.text}
								description={
									previewOf(note.text) ? undefined : "Your starting point"
								}
								busy={createFromTemplate.isPending}
								onUse={() => void use(note.id)}
							/>
						))}
					</div>
				</section>
			)}
			{ready.length > 0 && (
				<section aria-label="Ready to use" className="grid gap-3">
					<Text size="footnote" tone="secondary" weight="medium">
						Ready to use
					</Text>
					<div className={grid}>
						{ready.map((item) => (
							<TemplateCard
								key={item.id}
								name={item.name}
								text={item.text}
								busy={createFromTemplate.isPending}
								onUse={() => void use(item.id)}
							/>
						))}
					</div>
				</section>
			)}
			{ready.length === 0 && mine.length === 0 && (
				<Text size="caption" tone="secondary" className="py-6 text-center">
					No matching templates.
				</Text>
			)}
		</div>
	);
}
