import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { HistoryPolicySettings } from "@/components/settings/history-policy";
import {
	historyPolicyQuery,
	historyUsageQuery,
} from "@/features/notebooks/history";
import {
	formatStorageSize,
	STORAGE_PARTS,
	storageUsageQuery,
} from "@/features/settings/storage";

export const Route = createFileRoute("/_notes/settings/storage")({
	staticData: { title: "Storage & history" },
	loader: ({ context }) =>
		Promise.all([
			context.queryClient.query({ ...storageUsageQuery, staleTime: "static" }),
			context.queryClient.query({ ...historyPolicyQuery, staleTime: "static" }),
			context.queryClient.query({ ...historyUsageQuery, staleTime: "static" }),
		]),
	component: RouteComponent,
});

function RouteComponent() {
	const { data } = useSuspenseQuery(storageUsageQuery);
	const { data: policy } = useSuspenseQuery(historyPolicyQuery);
	const { data: usage } = useSuspenseQuery(historyUsageQuery);
	const total = data.notes + data.history + data.attachments + data.readable;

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
						{formatStorageSize(total)}
					</Text>
				</div>
				<div
					role="img"
					aria-label="Share of storage by kind"
					className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-fill-quaternary"
				>
					{total > 0 &&
						STORAGE_PARTS.map(({ key, color }) => (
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
					{STORAGE_PARTS.map(({ key, label, color }) => (
						<li key={key} className="flex items-center gap-3 text-subheadline">
							<span
								aria-hidden
								className="size-2.5 shrink-0 rounded-full"
								style={{ background: color }}
							/>
							<span className="grow">{label}</span>
							<span className="text-label-secondary tabular-nums">
								{formatStorageSize(data[key])}
							</span>
						</li>
					))}
				</ul>
				<Text as="p" size="caption" tone="secondary">
					Readable copies are the plain files beside the sealed notebook, so
					other apps can open your notes.
				</Text>
			</section>
			<HistoryPolicySettings policy={policy} usage={usage} />
		</div>
	);
}
