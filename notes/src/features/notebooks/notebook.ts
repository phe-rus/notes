import { computeSheet } from "@notables/kernel/utils/sheet";
import {
	type QueryClient,
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { z } from "zod";
import { invokeCommand } from "@/lib/platform";
import { noteFlushers } from "./note-lifecycle";
import { revealedSensitiveNote } from "./sensitive";

/**
 * The built-in "All notes" view shows every folder and note. Its sidebar row
 * has no add action and cannot be renamed, deleted, moved or dropped into.
 */
export const ALL_NOTES_ID = "all";

export const artifactKindSchema = z.enum(["folder", "file"]);

export const propertySchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: z.enum(["text", "number", "date", "checkbox"]),
});
export const databaseSchema = z.object({
	properties: z.array(propertySchema),
	view: z.enum(["table", "list", "gallery"]),
	sortBy: z.string().nullable().default(null),
	descending: z.boolean().default(false),
	filter: z.string().default(""),
	enabled: z.boolean().default(true),
});
export type PropertyDefinition = z.infer<typeof propertySchema>;
export type DatabaseConfig = z.infer<typeof databaseSchema>;

export const artifactSchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: artifactKindSchema,
	parentId: z.string().nullable(),
	/** Milliseconds since the Unix epoch. */
	updatedAt: z.number(),
	/** What the note says as plain lines, for previews, search and #tags. */
	text: z.string(),
	database: databaseSchema.nullable().default(null),
	props: z
		.record(
			z.string(),
			z.union([z.string(), z.number(), z.boolean(), z.null()]),
		)
		.default({}),
	isTemplate: z.boolean().default(false),
	sensitive: z.boolean().default(false),
	links: z.array(z.string()).default([]),
});

export const artifactsSchema = z.array(artifactSchema);

export const newArtifactSchema = artifactSchema.pick({
	name: true,
	kind: true,
	parentId: true,
});

export type ArtifactKind = z.infer<typeof artifactKindSchema>;
export type Artifact = z.infer<typeof artifactSchema>;
export type NewArtifact = z.infer<typeof newArtifactSchema>;

type MoveArtifact = {
	id: string;
	parentId: string | null;
	beforeId: string | null;
};

/** One place that knows the cache key, so every read and invalidation agrees. */
export const artifactsQueryOptions = queryOptions({
	queryKey: ["artifacts"],
	queryFn: async () =>
		artifactsSchema.parse(await invokeCommand("list_artifacts")),
});

/** Stable query keys keep typing from creating a new cache entry for every save. */
export const GRAPH_QUERY_KEY = "note-graph";
const DERIVED_KEYS = ["connections", GRAPH_QUERY_KEY, "search"];

/** Reads built from note text; they go stale whenever a note changes. */
export function refreshDerived(client: QueryClient) {
	return Promise.all(
		DERIVED_KEYS.map((key) => client.invalidateQueries({ queryKey: [key] })),
	);
}

export async function refreshNotebook(client: QueryClient) {
	await Promise.all([
		client.invalidateQueries({ queryKey: ["artifacts"] }),
		client.invalidateQueries({ queryKey: ["trash"] }),
		refreshDerived(client),
	]);
}

/** After files changed outside the app: notebook data and every open body, nothing else. */
export async function refreshAfterExternalEdit(client: QueryClient) {
	await Promise.all([
		refreshNotebook(client),
		client.invalidateQueries({ queryKey: ["artifact-body"] }),
	]);
}

/** Puts a name in the local list now, ahead of the write, and drops any refresh still on its way that would bring back an older one. */
async function showName(queryClient: QueryClient, id: string, name: string) {
	await queryClient.cancelQueries({ queryKey: artifactsQueryOptions.queryKey });
	queryClient.setQueryData(
		artifactsQueryOptions.queryKey,
		(list?: Artifact[]) =>
			list?.map((artifact) =>
				artifact.id === id ? { ...artifact, name } : artifact,
			),
	);
}

/** A note's body, read from its file when the note opens: the list leaves bodies out. */
export const artifactBodyQueryOptions = (id: string) =>
	queryOptions({
		queryKey: ["artifact-body", id],
		queryFn: () => invokeCommand<string>("get_artifact_body", { args: { id } }),
	});

/** The notebook's items and the four changes you can make to them. */
export function useArtifacts() {
	const queryClient = useQueryClient();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);

	const onSuccess = () => refreshNotebook(queryClient);

	const create = useMutation({
		mutationFn: async (newArtifact: NewArtifact) =>
			artifactSchema.parse(
				await invokeCommand("create_artifact", { args: newArtifact }),
			),
		onSuccess,
	});
	const createFromTemplate = useMutation({
		mutationFn: async (args: {
			templateId: string;
			parentId: string | null;
		}) => {
			await noteFlushers.get(args.templateId)?.();
			return artifactSchema.parse(
				await invokeCommand("create_from_template", { args }),
			);
		},
		onSuccess,
	});
	const setTemplate = useMutation({
		mutationFn: (args: { id: string; template: boolean }) =>
			invokeCommand("set_template", { args }),
		onSuccess,
	});
	const setSensitive = useMutation({
		mutationFn: async (args: { id: string; sensitive: boolean }) => {
			await noteFlushers.get(args.id)?.();
			return artifactSchema.parse(
				await invokeCommand("set_artifact_sensitive", { args }),
			);
		},
		onSuccess: async (saved) => {
			revealedSensitiveNote.set(null);
			await queryClient.cancelQueries({
				queryKey: artifactsQueryOptions.queryKey,
			});
			queryClient.setQueryData(
				artifactsQueryOptions.queryKey,
				(list?: Artifact[]) =>
					list?.map((item) => (item.id === saved.id ? saved : item)),
			);
			await onSuccess();
		},
	});

	// The new name shows at once, from the local list; the write follows. What
	// comes back refreshes its text and time without undoing a newer typed name.
	const rename = useMutation({
		mutationFn: async ({ id, name }: Artifact) =>
			artifactSchema.parse(
				await invokeCommand("rename_artifact", { args: { id, name } }),
			),
		onMutate: ({ id, name }) => showName(queryClient, id, name),
		onSuccess: async (saved) => {
			queryClient.setQueryData(
				artifactsQueryOptions.queryKey,
				(list?: Artifact[]) =>
					list?.map((artifact) =>
						artifact.id === saved.id
							? {
									...artifact,
									updatedAt: saved.updatedAt,
									text:
										artifact.name === saved.name ? saved.text : artifact.text,
								}
							: artifact,
					),
			);
			const bodyQuery = artifactBodyQueryOptions(saved.id);
			await queryClient.cancelQueries({ queryKey: bodyQuery.queryKey });
			await queryClient.fetchQuery({ ...bodyQuery, staleTime: 0 });
			await refreshDerived(queryClient);
		},
		onError: onSuccess,
	});

	const remove = useMutation({
		mutationFn: (id: string) =>
			invokeCommand<void>("delete_artifact", { args: { id } }),
		onSuccess,
	});

	const move = useMutation({
		mutationFn: async (args: MoveArtifact) =>
			artifactSchema.parse(await invokeCommand("move_artifact", { args })),
		onSuccess,
	});

	const updateBody = useMutation({
		mutationFn: async (args: { id: string; body: string; text: string }) =>
			artifactSchema.parse(
				await invokeCommand("update_artifact_body", { args }),
			),
		// The editor already shows what was typed. Keep the body a reopened note
		// starts from current, and refresh the lists.
		onSuccess: (_saved, { id, body }) => {
			queryClient.setQueryData(artifactBodyQueryOptions(id).queryKey, body);
			return onSuccess();
		},
	});

	return {
		artifacts,
		create,
		createFromTemplate,
		setTemplate,
		setSensitive,
		rename,
		remove,
		move,
		updateBody,
		showName: (id: string, name: string) => showName(queryClient, id, name),
	};
}

/** The folders from the top down to `id`, for a path above a note. */
export function trailOf(
	byId: ReadonlyMap<string, Artifact>,
	id: string | null,
) {
	const trail: { id: string; name: string }[] = [];
	for (let at = byId.get(id ?? ""); at; at = byId.get(at.parentId ?? "")) {
		trail.unshift({ id: at.id, name: at.name });
	}
	return trail;
}

/** True when `id` is `ancestorId` or sits anywhere beneath it. */
export function isWithin(
	byId: ReadonlyMap<string, Artifact>,
	ancestorId: string,
	id: string,
) {
	for (let at = byId.get(id); at; at = byId.get(at.parentId ?? "")) {
		if (at.id === ancestorId) return true;
	}
	return false;
}

const PREVIEW_LENGTH = 140;

/** The start of a note's text on one line, for lists. The first line is the title, which a list already shows as the name. */
export function previewOf(text: string) {
	return text
		.split("\n")
		.slice(1)
		.map((line) => {
			const row = parseLine(line);

			return row.amount ? `${row.text} ${row.amount}` : row.text;
		})
		.join("\n")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, PREVIEW_LENGTH);
}

/** The notes in a folder and in every folder beneath it, newest first. "All notes" lists every note. */
export function notesIn(artifacts: Artifact[], folderId: string) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));

	return artifacts
		.filter(
			(artifact) =>
				artifact.kind === "file" &&
				(folderId === ALL_NOTES_ID || isWithin(byId, folderId, artifact.id)),
		)
		.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** One line of a note's saved text, with the marker that says what kind of block it came from. */
export type PreviewLine = {
	kind: "check" | "bullet" | "number" | "heading" | "text";
	done: boolean;
	text: string;
	/** A line that ends in a number ("Rent 1,150") splits into its label and amount. */
	amount?: string;
};

const AMOUNT = /^(.*\S)\s+([-+]?[$€£]?\d[\d,]*(?:\.\d+)?[%kKmM]?)$/;

/** Reads the light markers the editor leaves in a note's saved text. */
export function parseLine(line: string): PreviewLine {
	const row = parseMarked(line);
	const split =
		row.kind === "text" || row.kind === "bullet" ? AMOUNT.exec(row.text) : null;

	return split ? { ...row, text: split[1], amount: split[2] } : row;
}

function parseMarked(line: string): PreviewLine {
	const check = /^- \[( |x)\] (.*)$/.exec(line);
	if (check) return { kind: "check", done: check[1] === "x", text: check[2] };
	const bullet = /^- (.*)$/.exec(line);
	if (bullet) return { kind: "bullet", done: false, text: bullet[1] };
	const number = /^\d+\. (.*)$/.exec(line);
	if (number) return { kind: "number", done: false, text: number[1] };
	const heading = /^## (.*)$/.exec(line);
	if (heading) return { kind: "heading", done: false, text: heading[1] };

	return { kind: "text", done: false, text: line };
}

/** What a card shows of a note: its lines after the title, as blocks, without blanks. */
export function previewLines(text: string, max = 7): PreviewLine[] {
	return text
		.split("\n")
		.slice(1)
		.filter((line) => line.trim() !== "")
		.slice(0, max)
		.map(parseLine);
}

export type Budget = {
	income: number;
	spent: number;
	left: number;
	/** The biggest spending rows, each with its share of the biggest one (0 to 1). */
	top: Array<{ label: string; amount: number; share: number }>;
};

const toNumber = (amount: string) =>
	Number.parseFloat(amount.replace(/[^\d.-]/g, "")) || 0;

/**
 * A note with an Income and a Spending section of "name amount" rows is a
 * budget: it reads as how much is left and where the money goes.
 */
export function budgetOf(text: string): Budget | null {
	let section: "income" | "spending" | null = null;
	const income: number[] = [];
	const spending: Array<{ label: string; amount: number }> = [];
	for (const raw of text.split("\n").slice(1)) {
		const line = parseLine(raw);
		if (
			line.kind === "heading" ||
			/^(income|earnings|spending|expenses)$/i.test(line.text)
		) {
			const name = line.text.toLowerCase();
			section = /income|earn|salary/.test(name)
				? "income"
				: /spend|expense|cost/.test(name)
					? "spending"
					: null;
			continue;
		}
		if (!section || !line.amount) continue;
		const amount = toNumber(line.amount);
		if (section === "income") income.push(amount);
		else spending.push({ label: line.text, amount });
	}
	if (income.length === 0 || spending.length === 0) return null;
	const total = income.reduce((sum, n) => sum + n, 0);
	const spent = spending.reduce((sum, row) => sum + row.amount, 0);
	const biggest = Math.max(...spending.map((row) => row.amount), 1);

	return {
		income: total,
		spent,
		left: total - spent,
		top: [...spending]
			.sort((a, b) => b.amount - a.amount)
			.slice(0, 2)
			.map((row) => ({ ...row, share: row.amount / biggest })),
	};
}

export type Countdown = {
	/** Whole days from today: 0 is today, negative is past. */
	days: number;
	date: Date;
	/** What is still to do, when the note has a checklist. */
	open: number;
	done: number;
};

const MONTHS = [
	"jan",
	"feb",
	"mar",
	"apr",
	"may",
	"jun",
	"jul",
	"aug",
	"sep",
	"oct",
	"nov",
	"dec",
];
const DATE =
	/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:,?\s+(\d{4}))?/i;
const OCCASION =
	/birthday|wedding|trip|flight|deadline|due|party|anniversary|holiday/i;

/** A note named for an occasion that mentions a date counts down to it. */
export function countdownOf(
	name: string,
	text: string,
	now: number,
): Countdown | null {
	if (!OCCASION.test(name)) return null;
	const found = DATE.exec(text);
	if (!found) return null;
	const today = new Date(now);
	const month = MONTHS.indexOf(found[2].toLowerCase());
	const date = new Date(
		found[3] ? Number(found[3]) : today.getFullYear(),
		month,
		Number(found[1]),
	);
	const midnight = new Date(
		today.getFullYear(),
		today.getMonth(),
		today.getDate(),
	);
	const lines = text.split("\n").map(parseLine);

	return {
		days: Math.round((date.getTime() - midnight.getTime()) / 86_400_000),
		date,
		open: lines.filter((l) => l.kind === "check" && !l.done).length,
		done: lines.filter((l) => l.kind === "check" && l.done).length,
	};
}

export type Secrets = {
	/** Rows of "label: value". Secret values are never kept for the card, only whether a row is one. */
	rows: Array<{ label: string; value: string | null }>;
};

const SECRET = /password|passcode|pin|secret|key|token/i;
const VAULT = /password|login|logins|wi-?fi|account|credential/i;

/** A note named like a vault of logins reads as a card whose secrets stay hidden. */
export function secretsOf(name: string, text: string): Secrets | null {
	if (!VAULT.test(name)) return null;
	const rows = text
		.split("\n")
		.slice(1)
		.map((line) => /^(.{1,40}?):\s*(.+)$/.exec(line))
		.filter((m): m is RegExpExecArray => m !== null)
		.map(([, label, value]) => ({
			label,
			// A secret's value is dropped here, so it can never reach the card.
			value: SECRET.test(label) ? null : value,
		}));

	return rows.length > 0 ? { rows: rows.slice(0, 4) } : null;
}

/** The rows of a note that holds a grid ("| a | b |" lines); null when it has none. */
export function gridOf(text: string): string[][] | null {
	const rows = text
		.split("\n")
		.filter((line) => /^\|.*\|$/.test(line.trim()))
		.map((line) =>
			line
				.trim()
				.slice(1, -1)
				.split("|")
				.map((cell) => cell.trim()),
		);

	if (rows.length < 2) return null;
	// Formula cells show what they work out to.
	const results = computeSheet(rows);

	return rows.map((row, r) => row.map((cell, c) => results[r]?.[c] ?? cell));
}

export type ColumnTotal = {
	label: string;
	sum: number;
	average: number;
	decimals: number;
};

/** The numeric columns of a grid (header row first): each with its sum and average. */
export function totalsOf(rows: string[][]): ColumnTotal[] {
	const [header, ...everyRow] = rows;
	// A row of its own totals is not counted again.
	const body = everyRow.filter((row) => !/^total/i.test(row[0] ?? ""));
	if (!header || body.length === 0) return [];

	return header.flatMap((label, column) => {
		const cells = body.map((row) => row[column]?.replace(/[,$€£]/g, "") ?? "");
		if (!cells.every((cell) => /^-?\d+(\.\d+)?$/.test(cell))) return [];
		const values = cells.map(Number);
		const decimals = Math.max(
			...cells.map((cell) => cell.split(".")[1]?.length ?? 0),
		);
		// Sum in the written units, so sorting decimal amounts cannot change a rounded average.
		const scale = 10 ** decimals;
		const sum =
			values.reduce((total, n) => total + Math.round(n * scale), 0) / scale;

		return [{ label, sum, average: sum / values.length, decimals }];
	});
}

const HASHTAG = /(?:^|\s)(#[\p{L}\p{N}_-]+)/gu;

/** The #tags written in one note's text, once each, in order. */
export function tagsOf(text: string): string[] {
	return [...new Set([...text.matchAll(HASHTAG)].map((match) => match[1]))];
}

/** Every #tag written in the notes with the notes that carry it: most used first, then by name. */
export function notesByTag(artifacts: Artifact[]): Array<[string, Artifact[]]> {
	const byTag = new Map<string, Artifact[]>();
	for (const artifact of artifacts) {
		if (artifact.kind !== "file") continue;
		const own = new Set<string>();
		for (const match of artifact.text.matchAll(HASHTAG)) own.add(match[1]);
		for (const tag of own)
			byTag.set(tag, [...(byTag.get(tag) ?? []), artifact]);
	}

	return [...byTag].sort(
		(a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
	);
}
