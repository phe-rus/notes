import { PlusSignIcon } from "@passui/icons/plus-sign";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import {
	type Artifact,
	type DatabaseConfig,
	refreshNotebook,
	useArtifacts,
} from "./notebook";
import { StatusDot } from "./property-kinds";

/** The property a board is grouped by: the chosen one, else the first select or status. */
export function boardProperty(config: DatabaseConfig) {
	const groups = config.properties.filter(
		(p) => p.kind === "select" || p.kind === "status",
	);

	return groups.find((p) => p.id === config.groupBy) ?? groups[0];
}

/** Notes as cards in columns, one column for each choice; drag a card to change its choice. */
export function Board({
	folder,
	rows,
	config,
}: {
	folder: Artifact;
	rows: Artifact[];
	config: DatabaseConfig;
}) {
	const client = useQueryClient();
	const { create } = useArtifacts();
	const group = boardProperty(config);
	const [over, setOver] = useState<string | null>(null);
	const set = useMutation({
		mutationFn: (args: { id: string; value: string | null }) =>
			invokeCommand("set_property", {
				args: { id: args.id, key: group?.id, value: args.value },
			}),
		onSuccess: () => refreshNotebook(client),
	});
	const add = useMutation({
		mutationFn: async (value: string | null) => {
			const note = await create.mutateAsync({
				name: "Untitled",
				kind: "file",
				parentId: folder.id,
			});
			if (value && group)
				await invokeCommand("set_property", {
					args: { id: note.id, key: group.id, value },
				});
		},
		onSuccess: () => refreshNotebook(client),
	});
	if (!group)
		return (
			<Text tone="secondary" className="py-8">
				Add a select or status column in Database settings to group a board by.
			</Text>
		);
	const columns: { key: string; label: string; value: string | null }[] = [
		...group.options.map((option) => ({
			key: option,
			label: option,
			value: option,
		})),
		{ key: "", label: "No value", value: null },
	];
	const groupValue = (row: Artifact) => {
		const stored = row.props[group.id];

		return typeof stored === "string" && group.options.includes(stored)
			? stored
			: null;
	};
	const shown = config.properties.filter((p) => p.id !== group.id).slice(0, 2);

	return (
		<>
			{(set.isError || add.isError) && (
				<p role="alert" className="pb-2 text-footnote text-danger">
					{messageOf(set.error ?? add.error)}
				</p>
			)}
			<div className="flex items-start gap-3 overflow-x-auto pb-3">
				{columns.map((column) => {
					const cards = rows.filter((row) => groupValue(row) === column.value);

					return (
						<section
							key={column.key}
							aria-label={column.label}
							onDragOver={(event) => {
								event.preventDefault();
								setOver(column.key);
							}}
							onDragLeave={() =>
								setOver((now) => (now === column.key ? null : now))
							}
							onDrop={(event) => {
								event.preventDefault();
								setOver(null);
								const id = event.dataTransfer.getData("text/plain");
								const row = rows.find((item) => item.id === id);
								if (row && groupValue(row) !== column.value)
									set.mutate({ id, value: column.value });
							}}
							className={cn(
								"flex w-64 shrink-0 flex-col gap-2 rounded-xl bg-fill/50 p-2 transition-colors",
								over === column.key && "bg-accent/10",
							)}
						>
							<header className="flex items-center gap-1.5 px-1.5 pt-1 font-sans">
								{group.kind === "status" && column.value && (
									<StatusDot options={group.options} value={column.value} />
								)}
								<Text size="footnote" weight="medium">
									{column.label}
								</Text>
								<Text size="caption" tone="secondary" className="tabular-nums">
									{cards.length}
								</Text>
							</header>
							{cards.map((row) => (
								<article
									key={row.id}
									draggable
									onDragStart={(event) => {
										event.dataTransfer.setData("text/plain", row.id);
										event.dataTransfer.effectAllowed = "move";
									}}
									className="cursor-grab rounded-lg bg-surface p-2.5 font-sans shadow-[0_0_0_0.5px_var(--color-separator)] active:cursor-grabbing"
								>
									<Link
										to="/note/$id"
										params={{ id: row.id }}
										draggable={false}
										className="block truncate text-subheadline font-medium text-label no-underline hover:text-accent-text"
									>
										{row.name}
									</Link>
									{shown.map((p) => {
										const stored = row.props[p.id];
										const text = Array.isArray(stored)
											? stored.join(", ")
											: stored === undefined || stored === null || stored === ""
												? ""
												: String(stored);

										return text ? (
											<Text
												key={p.id}
												size="caption"
												tone="secondary"
												className="mt-0.5 block truncate"
											>
												{p.name}: {text}
											</Text>
										) : null;
									})}
								</article>
							))}
							<button
								type="button"
								disabled={add.isPending}
								onClick={() => add.mutate(column.value)}
								className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-left font-sans text-caption text-label-tertiary hover:bg-fill hover:text-label-secondary"
							>
								<PlusSignIcon className="size-3.5" aria-hidden /> New
							</button>
						</section>
					);
				})}
			</div>
		</>
	);
}
