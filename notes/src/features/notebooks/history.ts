import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createAtom } from "@tanstack/react-store";
import { invokeCommand } from "@/lib/platform";
import { externalEdits } from "./external";
import {
	type Artifact,
	artifactBodyQueryOptions,
	artifactsQueryOptions,
	refreshNotebook,
} from "./notebook";

export const historyRequested = createAtom<string | null>(null);
export type HistoryCursor = {
	parentId: string | null;
	branchId: string;
	branchName: string;
};
export type VersionSummary = {
	id: string;
	capturedAt: number;
	kept: boolean;
	label: string;
	name: string;
	bytes: number;
	damaged: boolean;
	history?: HistoryCursor | null;
};
export type Version = Omit<VersionSummary, "bytes" | "damaged"> & {
	body: string;
	text: string;
};
export type HistoryPolicy = {
	intervalMinutes: number;
	retentionDays: number;
	maxVersions: number;
	budgetMb: number;
};
export type HistoryUsage = { bytes: number; versions: number; kept: number };
export type OutlineHeading = {
	title: string;
	level: number;
	words: number;
	current: boolean;
	element: HTMLElement;
};
export const historyPolicyQuery = queryOptions({
	queryKey: ["history-policy"],
	queryFn: () => invokeCommand<HistoryPolicy>("history_policy"),
});
export const historyUsageQuery = queryOptions({
	staleTime: 0,
	queryKey: ["history-usage"],
	queryFn: () => invokeCommand<HistoryUsage>("history_usage"),
});

/** Marks lines that differ from the other version without loading rich editors. */
export function historyLines(current: string, previous: string) {
	const counts = new Map<string, number>();
	for (const line of current.split("\n"))
		counts.set(line, (counts.get(line) ?? 0) + 1);
	return previous.split("\n").map((text) => {
		const count = counts.get(text) ?? 0;
		if (count) counts.set(text, count - 1);
		return { text, changed: count === 0 };
	});
}

/** Keeps history commands and their cache updates out of the timeline. */
export function useNoteHistory({
	note,
	open,
	selected,
	onRestore,
}: {
	note: Artifact;
	open: boolean;
	selected: string | null | undefined;
	onRestore: () => void;
}) {
	const client = useQueryClient();
	const versions = useQuery({
		enabled: open,
		staleTime: 0,
		queryKey: versionKeys(note.id),
		queryFn: () =>
			invokeCommand<VersionSummary[]>("list_versions", {
				args: { id: note.id },
			}),
	});
	const cursor = useQuery({
		enabled: open,
		staleTime: 0,
		queryKey: cursorKey(note.id),
		queryFn: () =>
			invokeCommand<HistoryCursor>("history_cursor", { args: { id: note.id } }),
	});
	const selectedId =
		selected === undefined
			? (versions.data?.find((version) => version.id === cursor.data?.parentId)
					?.id ??
				versions.data?.[0]?.id ??
				null)
			: selected;
	const version = useQuery({
		queryKey: versionKeys(note.id, selectedId),
		enabled: open && selectedId !== null,
		queryFn: () =>
			invokeCommand<Version>("read_version", {
				args: { id: note.id, versionId: selectedId },
			}),
	});
	const refresh = () =>
		Promise.all([
			client.invalidateQueries({ queryKey: versionKeys(note.id) }),
			client.invalidateQueries(historyUsageQuery),
			client.invalidateQueries({ queryKey: cursorKey(note.id) }),
		]);
	const keep = useMutation({
		mutationFn: (label: string) =>
			invokeCommand("keep_version", { args: { id: note.id, label } }),
		onSuccess: refresh,
	});
	const pin = useMutation({
		mutationFn: (kept: boolean) =>
			invokeCommand("set_version_kept", {
				args: { id: note.id, versionId: selectedId, kept },
			}),
		onSuccess: refresh,
	});
	const onChange = async (saved: Artifact) => {
		await client.cancelQueries(artifactBodyQueryOptions(note.id));
		if (version.data)
			client.setQueryData(
				artifactBodyQueryOptions(note.id).queryKey,
				version.data.body,
			);
		client.setQueryData(
			artifactsQueryOptions.queryKey,
			(items: Artifact[] | undefined) =>
				items?.map((item) => (item.id === note.id ? saved : item)),
		);
		await Promise.all([
			refreshNotebook(client),
			client.invalidateQueries(artifactBodyQueryOptions(note.id)),
			refresh(),
		]);
		externalEdits.set((n) => n + 1);
		onRestore();
	};
	const restore = useMutation({
		mutationFn: () =>
			invokeCommand<Artifact>("restore_version", {
				args: { id: note.id, versionId: selectedId },
			}),
		onSuccess: onChange,
	});
	const branch = useMutation({
		mutationFn: (name: string) =>
			invokeCommand<Artifact>("branch_version", {
				args: { id: note.id, versionId: selectedId, name },
			}),
		onSuccess: onChange,
	});
	return { versions, version, cursor, selectedId, keep, pin, restore, branch };
}

/** Counts added and removed words relative to a saved checkpoint. */
export function historyChanges(previous: string, current: string) {
	const before = previous.match(/\S+/g)?.join("\n") ?? "";
	const after = current.match(/\S+/g)?.join("\n") ?? "";
	return {
		added: historyLines(before, after).filter(
			(line) => line.changed && line.text,
		).length,
		removed: historyLines(after, before).filter(
			(line) => line.changed && line.text,
		).length,
	};
}

const cursorKey = (id: string) => ["history-cursor", id];

function versionKeys(id: string, selected?: string | null) {
	return selected === undefined ? ["versions", id] : ["versions", id, selected];
}

/** Reads headings after the editor flushes, so outline navigation targets live blocks. */
export function readOutline(): OutlineHeading[] {
	const editor = document.querySelector('[data-lexical-editor="true"]');
	if (!editor) return [];
	const headings = Array.from(
		editor.querySelectorAll(":scope > h1, :scope > h2, :scope > h3"),
	);
	const top =
		(editor.closest("[data-note-scroll]")?.getBoundingClientRect().top ?? 0) +
		80;
	const current =
		headings
			.filter((heading) => heading.getBoundingClientRect().top <= top)
			.at(-1) ?? headings[0];
	return headings
		.filter((element): element is HTMLElement => element instanceof HTMLElement)
		.map((element) => {
			const level = Number(element.tagName.slice(1));
			const text = [];
			for (
				let next = element.nextElementSibling;
				next;
				next = next.nextElementSibling
			) {
				if (
					/^H[1-3]$/.test(next.tagName) &&
					Number(next.tagName.slice(1)) <= level
				)
					break;
				text.push(next.textContent ?? "");
			}
			return {
				title: element.textContent?.trim() || "Untitled",
				level,
				current: element === current,
				words: text.join(" ").trim().match(/\S+/g)?.length ?? 0,
				element,
			};
		});
}
