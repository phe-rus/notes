import { Text } from "@passui/react/text";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import { previewOf } from "./note-text";
import {
	type PropertyDefinition,
	refreshNotebook,
	useArtifacts,
} from "./notebook";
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
	{ value: "builtin:receipt", label: "Receipt" },
	{ value: "builtin:invoice", label: "Invoice" },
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

type Column = [
	name: string,
	kind: PropertyDefinition["kind"],
	options?: string[],
];

/** Ready-made databases: a folder whose notes are rows, with its columns already set up. */
const DATABASE_TEMPLATES: {
	name: string;
	description: string;
	columns: Column[];
}[] = [
	{
		name: "Task tracker",
		description: "What to do, by when",
		columns: [
			["Status", "status", ["To do", "In progress", "Done"]],
			["Due", "date"],
			["Priority", "select", ["Low", "Medium", "High"]],
		],
	},
	{
		name: "Contacts",
		description: "People and how to reach them",
		columns: [
			["Phone", "text"],
			["Email", "url"],
			["Company", "text"],
			["Group", "multiselect", ["Family", "Friends", "Work", "Clients"]],
		],
	},
	{
		name: "Reading list",
		description: "Books and articles",
		columns: [
			["Author", "text"],
			["Status", "status", ["To read", "Reading", "Finished"]],
			["Rating", "number"],
			["Link", "url"],
		],
	},
	{
		name: "Expenses",
		description: "Money out, by category",
		columns: [
			["Amount", "number"],
			["Category", "select", ["Food", "Transport", "Home", "Health", "Other"]],
			["Date", "date"],
			["Paid", "checkbox"],
		],
	},
	{
		name: "Inventory",
		description: "Stock and where it is",
		columns: [
			["In stock", "number"],
			["Price", "number"],
			["Place", "text"],
			["Updated", "edited"],
		],
	},
	{
		name: "Projects",
		description: "Work in progress",
		columns: [
			["Stage", "status", ["Idea", "Doing", "Done"]],
			["Owner", "text"],
			["Deadline", "date"],
			["Tags", "multiselect", ["Design", "Build", "Review"]],
		],
	},
];

/** The card face of a database: its name over the first columns as a table. */
const databaseText = (name: string, columns: Column[]) =>
	`${name}\n| Name | ${columns
		.slice(0, 2)
		.map((column) => column[0])
		.join(" | ")} |\n|  |  |  |\n|  |  |  |`;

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
	const client = useQueryClient();
	const { create } = useArtifacts();
	const makeDatabase = async (
		template: (typeof DATABASE_TEMPLATES)[number],
	) => {
		try {
			const folder = await create.mutateAsync({
				name: template.name,
				kind: "folder",
				parentId: null,
			});
			await invokeCommand("configure_database", {
				args: {
					id: folder.id,
					config: {
						view: "table",
						sortBy: "name",
						descending: false,
						filter: "",
						groupBy: null,
						filters: [],
						enabled: true,
						properties: template.columns.map(([name, kind, options]) => ({
							id: crypto.randomUUID(),
							name,
							kind,
							options: options ?? [],
						})),
					},
				},
			});
			await refreshNotebook(client);
			void navigate({ to: "/folder/$id", params: { id: folder.id } });
		} catch {
			/* The error shows under the search field. */
		}
	};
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
		"grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6 max-md:grid-cols-3 max-md:gap-x-2 max-md:gap-y-4";

	return (
		<div className="grid gap-6 px-5 pt-4 pb-10 max-md:px-3 max-md:pt-14">
			<Text
				as="h1"
				weight="bold"
				className="px-1 text-[34px]! leading-[41px]! tracking-tight md:hidden"
			>
				Templates
			</Text>
			{create.isError && (
				<Text role="alert" size="caption" tone="danger">
					{messageOf(create.error)}
				</Text>
			)}
			{createFromTemplate.isError && (
				<Text role="alert" size="caption" tone="danger">
					{messageOf(createFromTemplate.error)}
				</Text>
			)}
			<section aria-label="Databases" className="grid gap-3">
				<Text size="footnote" tone="secondary" weight="medium">
					Databases
				</Text>
				<div className={grid}>
					{DATABASE_TEMPLATES.map((template) => (
						<TemplateCard
							key={template.name}
							name={template.name}
							text={databaseText(template.name, template.columns)}
							description={template.description}
							busy={create.isPending}
							label={`New database from ${template.name}`}
							onUse={() => void makeDatabase(template)}
						/>
					))}
				</div>
			</section>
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
