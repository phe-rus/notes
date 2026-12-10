import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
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
import { useState } from "react";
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
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function Storage() {
	const storage = useQuery(storageUsageQuery);
	const policy = useQuery(historyPolicyQuery);
	const usage = useQuery(historyUsageQuery);
	return (
		<>
			<ItemGroup
				size="sm"
				className={GROUP}
				title="Storage"
				footer="What this notebook takes on this device. Readable copies are the plain files kept beside the sealed notebook."
			>
				{(
					[
						["Notes", storage.data?.notes],
						["Version history", storage.data?.history],
						["Attachments", storage.data?.attachments],
						["Readable copies", storage.data?.readable],
					] as const
				).map(([label, bytes]) => (
					<Item key={label}>
						<ItemContent>
							<ItemTitle>{label}</ItemTitle>
							<ItemDescription>
								{bytes !== undefined
									? size(bytes)
									: storage.isError
										? "Couldn't read storage usage"
										: "Measuring…"}
							</ItemDescription>
						</ItemContent>
					</Item>
				))}
			</ItemGroup>
			<ItemGroup
				size="sm"
				className={GROUP}
				title="Version history"
				footer="Automatic versions use compressed, encrypted storage on this device. Versions you keep forever are never removed by cleanup."
			>
				<Item>
					<ItemContent>
						<ItemTitle>History storage</ItemTitle>
						<ItemDescription>
							{usage.data
								? `${(usage.data.bytes / 1024 / 1024).toFixed(2)} MB · ${usage.data.versions} versions · ${usage.data.kept} kept forever`
								: usage.isError
									? "Couldn't read storage usage"
									: "Measuring…"}
						</ItemDescription>
					</ItemContent>
				</Item>
			</ItemGroup>
			{policy.data ? (
				<HistoryForm key={JSON.stringify(policy.data)} initial={policy.data} />
			) : (
				<Text tone={policy.isError ? "danger" : "secondary"}>
					{policy.isError
						? messageOf(policy.error)
						: "Loading history settings…"}
				</Text>
			)}
		</>
	);
}

function HistoryForm({ initial }: { initial: HistoryPolicy }) {
	const client = useQueryClient();
	const [value, setValue] = useState(initial);
	const refresh = () =>
		Promise.all([
			client.invalidateQueries(historyPolicyQuery),
			client.invalidateQueries(historyUsageQuery),
		]);
	const save = useMutation({
		mutationFn: () =>
			invokeCommand("set_history_policy", { args: { policy: value } }),
		onSuccess: refresh,
	});
	const cleanup = useMutation({
		mutationFn: () => invokeCommand<number>("clean_history"),
		onSuccess: refresh,
	});
	const fields = [
		{
			key: "intervalMinutes",
			label: "Checkpoint interval (minutes)",
			min: 1,
			max: 60,
		},
		{
			key: "retentionDays",
			label: "Keep automatic versions (days)",
			min: 1,
			max: 3650,
		},
		{
			key: "maxVersions",
			label: "Automatic versions per note",
			min: 1,
			max: 10000,
		},
		{
			key: "budgetMb",
			label: "Automatic history limit (MB)",
			min: 1,
			max: 10240,
		},
	] as const;
	return (
		<form
			className="flex flex-col gap-4"
			onSubmit={(e) => {
				e.preventDefault();
				save.mutate();
			}}
		>
			<ItemGroup size="sm" title="History limits" className={GROUP}>
				{fields.map(({ key, label, min, max }) => (
					<Item key={key}>
						<ItemContent>
							<ItemTitle>
								<label htmlFor={`history-${key}`}>{label}</label>
							</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Input
								id={`history-${key}`}
								className="w-24!"
								type="number"
								min={min}
								max={max}
								required
								value={value[key]}
								onChange={(e) =>
									setValue({ ...value, [key]: e.target.valueAsNumber })
								}
							/>
						</ItemActions>
					</Item>
				))}
			</ItemGroup>
			<Text size="footnote" tone="secondary">
				Cleanup removes the oldest automatic versions beyond these limits. Your
				current notes and kept versions stay.
			</Text>
			<div className="flex flex-wrap gap-2">
				<Button
					size="sm"
					variant="accent"
					type="submit"
					disabled={save.isPending || cleanup.isPending}
				>
					Save limits
				</Button>
				<Button
					size="sm"
					variant="ghost"
					type="button"
					disabled={save.isPending || cleanup.isPending}
					onClick={() =>
						setValue({
							intervalMinutes: 5,
							retentionDays: 30,
							maxVersions: 100,
							budgetMb: 100,
						})
					}
				>
					Use recommended
				</Button>
				<Button
					size="sm"
					variant="ghost"
					type="button"
					disabled={
						save.isPending ||
						cleanup.isPending ||
						JSON.stringify(initial) !== JSON.stringify(value)
					}
					onClick={() => cleanup.mutate()}
				>
					Clean up now
				</Button>
			</div>
			{save.isSuccess && (
				<Text size="footnote" tone="secondary" role="status">
					History limits saved.
				</Text>
			)}
			{cleanup.isSuccess && (
				<Text size="footnote" tone="secondary" role="status">
					Removed {cleanup.data} automatic versions.
				</Text>
			)}
			{(save.isError || cleanup.isError) && (
				<Text role="alert" tone="danger">
					{messageOf(save.error ?? cleanup.error)}
				</Text>
			)}
		</form>
	);
}
