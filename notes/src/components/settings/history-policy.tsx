import { Button } from "@passui/react/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FlatChoice } from "@/components/flat-choice";
import { GROUP } from "@/components/settings/rows";
import {
	type HistoryPolicy,
	historyPolicyQuery,
	historyUsageQuery,
} from "@/features/notebooks/history";
import { messageOf } from "@/features/security/status";
import { storageUsageQuery } from "@/features/settings/storage";
import { invokeCommand } from "@/lib/platform";
export function HistoryPolicySettings({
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
