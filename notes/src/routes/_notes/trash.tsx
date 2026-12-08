import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import { trashQueryOptions, useTrash } from "@/features/notebooks/trash";
import { TrashErase } from "@/features/notebooks/trash-erase";
import { TrashRestore } from "@/features/notebooks/trash-restore";
import { messageOf } from "@/features/security/status";
import { formatWhen } from "@/lib/format-age";

export const Route = createFileRoute("/_notes/trash")({
	staticData: { title: "Recently deleted" },
	loader: ({ context }) => context.queryClient.prefetchQuery(trashQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { trash, entries, restore, erase, emptyAll } = useTrash();

	return (
		<section
			aria-label="Recently deleted"
			tabIndex={-1}
			className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-4 focus-visible:outline-2 focus-visible:outline-accent"
		>
			<div className="flex items-start justify-between gap-4">
				<Text size="footnote" tone="secondary">
					Restore notes and folders to their previous place. If a folder is no
					longer available, its notes return to All notes. Anything left here
					for 30 days is erased.
				</Text>
				{entries.length > 0 && (
					<TrashErase
						label="Empty"
						isDisabled={emptyAll.isPending}
						isPending={emptyAll.isPending}
						onErase={() => emptyAll.mutateAsync()}
					/>
				)}
			</div>
			{trash.isPending ? (
				<Text role="status" size="footnote" tone="secondary">
					Loading deleted items…
				</Text>
			) : trash.isError ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Couldn't load deleted items</EmptyTitle>
						<EmptyDescription>{messageOf(trash.error)}</EmptyDescription>
					</EmptyHeader>
					<Button
						size="sm"
						variant="secondary"
						onClick={() => void trash.refetch()}
					>
						Try again
					</Button>
				</Empty>
			) : entries.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Trash is empty</EmptyTitle>
						<EmptyDescription>
							Deleted notes wait here before they are gone for good.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<ul className="grid gap-1" aria-label="Deleted items">
					{entries.map(({ artifact, count }) => (
						<li
							key={artifact.id}
							className="flex min-w-0 items-center gap-3 rounded-lg px-3 py-3 hover:bg-fill/30"
						>
							{artifact.kind === "folder" ? (
								<FolderIcon
									className="size-4 shrink-0 text-label-secondary"
									aria-hidden
								/>
							) : (
								<NoteIcon
									className="size-4 shrink-0 text-label-secondary"
									aria-hidden
								/>
							)}
							<div className="flex min-w-0 grow flex-col gap-0.5">
								<Text
									as="span"
									size="subheadline"
									weight="semibold"
									truncate
									dir="auto"
									title={artifact.name}
								>
									{artifact.name}
								</Text>
								<Text as="span" size="caption" tone="secondary">
									Deleted{" "}
									<time dateTime={new Date(artifact.trashedAt).toISOString()}>
										{formatWhen(artifact.trashedAt, Date.now())}
									</time>
									{count > 1 &&
										` · ${count - 1} ${count === 2 ? "item" : "items"} inside`}
								</Text>
							</div>
							<TrashErase
								label="Delete"
								name={artifact.name}
								isDisabled={erase.isPending}
								isPending={
									erase.isPending && erase.variables.id === artifact.id
								}
								onErase={() => erase.mutateAsync({ id: artifact.id })}
							/>
							<TrashRestore
								name={artifact.name}
								isDisabled={restore.isPending}
								isPending={
									restore.isPending && restore.variables.id === artifact.id
								}
								onRestore={() =>
									restore.mutateAsync({ id: artifact.id, name: artifact.name })
								}
							/>
						</li>
					))}
				</ul>
			)}
			{restore.isError && (
				<Text role="alert" tone="danger" size="footnote">
					Couldn't restore this item. {messageOf(restore.error)}
				</Text>
			)}
			{restore.isSuccess && (
				<Text role="status" tone="secondary" size="footnote">
					Restored “{restore.data.name}”
					{restore.data.items.length > 1
						? ` and ${restore.data.items.length - 1} ${restore.data.items.length === 2 ? "item" : "items"} inside`
						: ""}
					.
				</Text>
			)}
		</section>
	);
}
