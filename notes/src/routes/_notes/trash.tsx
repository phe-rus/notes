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
import { useSelector } from "@tanstack/react-store";
import { TrashErase } from "@/components/trash/trash-erase";
import { TrashRestore } from "@/components/trash/trash-restore";
import { messageOf } from "@/features/security/status";
import { preferences } from "@/features/settings/preferences";
import { trashQueryOptions, useTrash } from "@/features/trash/trash";
import { formatWhen } from "@/lib/format-age";
import { usePhone } from "@/lib/use-phone";

export const Route = createFileRoute("/_notes/trash")({
	staticData: { title: "Recently deleted" },
	loader: ({ context }) => context.queryClient.prefetchQuery(trashQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { trash, entries, restore, erase } = useTrash();
	const view = useSelector(preferences, (prefs) => prefs.collectionView);
	const phone = usePhone();
	const gallery = !phone || view === "gallery";

	return (
		<section
			aria-label="Recently deleted"
			tabIndex={-1}
			className="flex w-full min-w-0 flex-col gap-3 px-5 pt-4 pb-10 focus-visible:outline-2 focus-visible:outline-accent max-md:px-4"
		>
			<Text size="footnote" tone="secondary" className="px-1">
				Erased for good after 30 days.
			</Text>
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
				<ul
					className={
						gallery
							? "flex flex-wrap items-start gap-x-6 gap-y-3"
							: "grid gap-2"
					}
					aria-label="Deleted items"
				>
					{entries.map(({ artifact, count }) => (
						<li
							key={artifact.id}
							className={
								gallery
									? `flex min-h-52 min-w-0 shrink-0 flex-col gap-3 rounded-xl border border-separator/60 bg-paper p-3 ${artifact.kind === "folder" ? "w-26" : "w-33"}`
									: "flex min-w-0 items-center gap-3 squircle rounded-xl bg-fill/40 py-2.5 ps-3 pe-2 [--squircle-radius:0.75rem]"
							}
						>
							<span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent">
								{artifact.kind === "folder" ? (
									<FolderIcon className="size-4.5" aria-hidden />
								) : (
									<NoteIcon className="size-4.5" aria-hidden />
								)}
							</span>
							<div className="flex min-w-0 grow flex-col">
								<Text
									as="span"
									size="subheadline"
									weight="medium"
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
							{gallery && artifact.kind === "file" && !artifact.sensitive && (
								<Text
									size="footnote"
									tone="secondary"
									className="line-clamp-4 w-full"
								>
									{artifact.text}
								</Text>
							)}
							<div
								className={
									gallery
										? "mt-auto flex items-center gap-1 self-end"
										: "flex shrink-0 items-center gap-1"
								}
							>
								<TrashRestore
									name={artifact.name}
									isDisabled={restore.isPending}
									isPending={
										restore.isPending && restore.variables.id === artifact.id
									}
									onRestore={() =>
										restore.mutateAsync({
											id: artifact.id,
											name: artifact.name,
										})
									}
								/>
								<TrashErase
									label="Delete"
									name={artifact.name}
									isDisabled={erase.isPending}
									isPending={
										erase.isPending && erase.variables.id === artifact.id
									}
									onErase={() => erase.mutateAsync({ id: artifact.id })}
								/>
							</div>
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
