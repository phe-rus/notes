import { Button } from "@passui/react/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { FlatChoice } from "@/components/flat-choice";
import {
	type HistoryPolicy,
	historyPolicyQuery,
	historyUsageQuery,
} from "@/features/notebooks/history";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import { GROUP } from "./rows";

type StorageUsage = {
	notes: number;
	history: number;
	attachments: number;
	readable: number;
};

const storageUsageQuery = queryOptions({
	staleTime: 0,
	queryKey: ["storage-usage"],
	queryFn: () => invokeCommand<StorageUsage>("storage_usage"),
});

function size(bytes: number) {
	if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
	if (bytes < 1024 * 1024 * 1024)
		return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
	return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

const PARTS = [
	{ key: "notes", label: "Notes", color: "var(--color-accent, #b4405a)" },
	{ key: "attachments", label: "Pictures and audio", color: "#e39a2e" },
	{ key: "history", label: "Version history", color: "#2c6193" },
	{ key: "readable", label: "Readable copies", color: "#9a948a" },
] as const;

/** How much room the notebook takes, then how long its history is kept: sensible choices that apply as you pick them. */
export function Storage() {
	const storage = useQuery(storageUsageQuery);
	const policy = useQuery(historyPolicyQuery);
	const usage = useQuery(historyUsageQuery);
	const data = storage.data;
	const total = data
		? data.notes + data.history + data.attachments + data.readable
		: 0;

	return (
		<div className="flex flex-col gap-5">
			<section
				aria-label="Storage"
				className="flex flex-col gap-4 rounded-2xl bg-paper px-5 py-5"
			>
				<div className="flex items-baseline justify-between">
					<Text as="p" size="footnote" tone="secondary">
						Used by this notebook
					</Text>
					<Text as="p" size="title2" weight="semibold" className="tabular-nums">
						{data ? size(total) : storage.isError ? "—" : "…"}
					</Text>
				</div>
				<div
					role="img"
					aria-label="Share of storage by kind"
					className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-fill-quaternary"
				>
					{data &&
						total > 0 &&
						PARTS.map(({ key, color }) => (
							<span
								key={key}
								className="h-full first:rounded-s-full last:rounded-e-full"
								style={{
									width: `${Math.max((data[key] / total) * 100, data[key] > 0 ? 1.5 : 0)}%`,
									background: color,
								}}
							/>
						))}
				</div>
				<ul className="m-0 flex list-none flex-col gap-2.5 p-0">
					{PARTS.map(({ key, label, color }) => (
						<li key={key} className="flex items-center gap-3 text-subheadline">
							<span
								aria-hidden
								className="size-2.5 shrink-0 rounded-full"
								style={{ background: color }}
							/>
							<span className="grow">{label}</span>
							<span className="text-label-secondary tabular-nums">
								{data ? size(data[key]) : "…"}
							</span>
						</li>
					))}
				</ul>
				<Text as="p" size="caption" tone="secondary">
					Readable copies are the plain files beside the sealed notebook, so
					other apps can open your notes.
				</Text>
			</section>
			{policy.data ? (
				<History policy={policy.data} usage={usage.data} />
			) : (
				<Text tone={policy.isError ? "danger" : "secondary"}>
					{policy.isError
						? messageOf(policy.error)
						: "Loading history settings…"}
				</Text>
			)}
		</div>
	);
}

function History({
	policy,
	usage,
}: {
	policy: HistoryPolicy;
	usage?: { bytes: number; versions: number; kept: number };
}) {
	const client = useQueryClient();
	const refresh = () =>
		Promise.all([
			client.invalidateQueries(historyPolicyQuery),
			client.invalidateQueries(historyUsageQuery),
			client.invalidateQueries(storageUsageQuery),
		]);
	const save = useMutation({
		mutationFn: (next: HistoryPolicy) =>
			invokeCommand("set_history_policy", { args: { policy: next } }),
		onSuccess: refresh,
	});
	const cleanup = useMutation({
		mutationFn: () => invokeCommand<number>("clean_history"),
		onSuccess: refresh,
	});
	const set = (patch: Partial<HistoryPolicy>) =>
		save.mutate({ ...policy, ...patch });

	return (
		<ItemGroup
			size="sm"
			className={GROUP}
			title="Version history"
			footer={
				usage
					? `${usage.versions} versions saved · ${usage.kept} kept forever. Versions you keep are never removed.`
					: "Versions you keep are never removed."
			}
		>
			<Item>
				<ItemContent>
					<ItemTitle>Keep versions for</ItemTitle>
				</ItemContent>
				<ItemActions>
					<FlatChoice
						label="Keep versions for"
						value={String(policy.retentionDays)}
						onChange={(v) => set({ retentionDays: Number(v) })}
						options={[
							{ value: "7", label: "A week" },
							{ value: "30", label: "A month" },
							{ value: "365", label: "A year" },
							{ value: "3650", label: "Forever" },
						]}
					/>
				</ItemActions>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Save a version every</ItemTitle>
				</ItemContent>
				<ItemActions>
					<FlatChoice
						label="Save a version every"
						value={String(policy.intervalMinutes)}
						onChange={(v) => set({ intervalMinutes: Number(v) })}
						options={[
							{ value: "5", label: "5 min" },
							{ value: "15", label: "15 min" },
							{ value: "60", label: "Hour" },
						]}
					/>
				</ItemActions>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>History can take up to</ItemTitle>
				</ItemContent>
				<ItemActions>
					<FlatChoice
						label="History size limit"
						value={String(policy.budgetMb)}
						onChange={(v) => set({ budgetMb: Number(v) })}
						options={[
							{ value: "100", label: "100 MB" },
							{ value: "500", label: "500 MB" },
							{ value: "1024", label: "1 GB" },
							{ value: "10240", label: "No limit" },
						]}
					/>
				</ItemActions>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Clear out old versions</ItemTitle>
					<ItemDescription className="line-clamp-none whitespace-normal">
						{cleanup.isSuccess
							? `Removed ${cleanup.data} old versions.`
							: cleanup.isError || save.isError
								? messageOf(cleanup.error ?? save.error)
								: "Frees room by removing versions past these limits. Your notes stay."}
					</ItemDescription>
				</ItemContent>
				<ItemActions>
					<Button
						size="sm"
						variant="ghost"
						className="text-danger!"
						disabled={save.isPending || cleanup.isPending}
						onClick={() => cleanup.mutate()}
					>
						Clear
					</Button>
				</ItemActions>
			</Item>
		</ItemGroup>
	);
}
