import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useState } from "react";
import { BookCover } from "@/components/books/book-cover";
import {
	permissionsQueryOptions,
	publicationQueryOptions,
	useLibraryMutation,
} from "@/features/books/library";
import { useReadingState } from "@/features/books/reading-state";
import { messageOf } from "@/features/security/status";
export const Route = createFileRoute("/_notes/books/book/$id")({
	staticData: { title: "Book" },
	validateSearch: (s: Record<string, unknown>) => ({
		from: typeof s.from === "string" ? s.from : undefined,
	}),
	loader: ({ context, params }) =>
		context.queryClient.query({
			...publicationQueryOptions(params.id),
			staleTime: "static",
		}),
	component: RouteComponent,
});
function RouteComponent() {
	const { id } = Route.useParams();
	const navigate = Route.useNavigate();
	const { data: entry } = useSuspenseQuery(publicationQueryOptions(id));
	const { data: permissions } = useSuspenseQuery(
		permissionsQueryOptions(entry),
	);
	const { state, save } = useReadingState(id);
	const [panel, setPanel] = useState<
		"permissions" | "remove" | "collection" | null
	>(null);
	const [collection, setCollection] = useState("");
	const remove = useLibraryMutation("books_remove");
	const collections = useLibraryMutation("books_collection");
	const exporting = useLibraryMutation("books_export");
	if (!entry)
		return (
			<Text className="p-6" tone="secondary">
				This book is not in your library.
			</Text>
		);
	return (
		<section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-5 pb-24 sm:px-6">
			<div className="flex gap-5">
				<BookCover
					title={entry.title}
					author={entry.author}
					image={entry.cover ?? undefined}
					className="w-28 sm:w-36"
				/>
				<div className="flex min-w-0 flex-1 flex-col items-start gap-2">
					<Text size="title3" weight="semibold" className="whitespace-normal">
						{entry.title}
					</Text>
					<Text tone="secondary">{entry.author || "Unknown author"}</Text>
					<Text size="caption" tone="secondary">
						{entry.origin === "preview"
							? "Your manuscript preview"
							: entry.origin === "import"
								? "Imported for personal reading"
								: "From your source"}{" "}
						· {entry.format.toUpperCase()}
					</Text>
					<Link
						to="/books/read/$id"
						params={{ id }}
						className="mt-2 inline-flex rounded-full bg-accent px-5 py-2 text-footnote font-semibold text-on-accent no-underline"
					>
						{state.position ? "Continue reading" : "Read"}
					</Link>
					<Button
						size="xs"
						variant="secondary"
						onClick={() => save({ liked: !state.liked })}
					>
						{state.liked ? "Saved" : "Save to Library shelf"}
					</Button>
				</div>
			</div>
			{entry.description && (
				<Text size="footnote" className="whitespace-normal">
					{entry.description.replace(/<[^>]*>/g, " ")}
				</Text>
			)}
			<div className="flex flex-wrap gap-2">
				<Button
					size="sm"
					variant="secondary"
					onClick={() => setPanel("permissions")}
				>
					Permissions
				</Button>
				{entry.origin !== "preview" && (
					<>
						<Button
							size="sm"
							variant="secondary"
							onClick={() => {
								setCollection(entry.collections.join(", "));
								setPanel("collection");
							}}
						>
							Collections
						</Button>
						<Button
							size="sm"
							variant="ghost"
							onClick={() => setPanel("remove")}
						>
							Remove download
						</Button>
					</>
				)}
				{entry.canonicalUrl && (
					<Button
						size="sm"
						variant="ghost"
						onClick={() => void openUrl(entry.canonicalUrl!)}
					>
						Source / report
					</Button>
				)}
				{permissions.export && (
					<Button
						size="sm"
						variant="secondary"
						onClick={() => exporting.mutate({ id })}
					>
						Export permitted copy
					</Button>
				)}
				{permissions.shareLink && entry.canonicalUrl && (
					<Button
						size="sm"
						variant="secondary"
						onClick={() =>
							void navigator.clipboard.writeText(entry.canonicalUrl!)
						}
					>
						Copy public link
					</Button>
				)}
			</div>
			<Text size="caption" tone="secondary">
				{entry.chapters.length} sections · {entry.words.toLocaleString()} words
			</Text>
			<section className="flex flex-col divide-y divide-separator/50 rounded-xl bg-paper px-4">
				{entry.chapters.map((chapter, index) => (
					<Link
						key={chapter.id}
						to="/books/read/$id"
						params={{ id }}
						search={{ c: chapter.id }}
						className="flex min-h-12 items-center gap-3 py-2 text-footnote text-label no-underline"
					>
						<span className="text-label-tertiary">{index + 1}</span>
						<span className="min-w-0 flex-1 truncate">{chapter.title}</span>
					</Link>
				))}
			</section>
			<Text size="footnote" tone="secondary" className="whitespace-normal">
				{entry.origin === "preview"
					? "This preview is private. Publication is managed on the Notables website."
					: "Private notes and highlights stay with your library. Public comments and reports require a connected publication service; a local file is not a published book."}
			</Text>
			<Dialog
				open={panel !== null}
				onOpenChange={({ open }) => {
					if (!open) setPanel(null);
				}}
			>
				<DialogContent className="mx-4 w-[calc(100%-2rem)] max-w-lg rounded-2xl p-5">
					<DialogTitle>
						{panel === "permissions"
							? "Book permissions"
							: panel === "collection"
								? "Collections"
								: "Remove this download?"}
					</DialogTitle>
					{panel === "permissions" ? (
						<div className="flex flex-col gap-3">
							<Text size="footnote" weight="semibold">
								{permissions.verified
									? "Grant signature and asset verified"
									: "Redistribution permission is not verified"}
							</Text>
							<Text
								size="footnote"
								tone="secondary"
								className="whitespace-normal"
							>
								{entry.licence.statement ||
									"No source licence statement is attached."}
							</Text>
							<Text size="footnote" className="whitespace-normal">
								Reading: allowed. File export:{" "}
								{permissions.export ? "permitted" : "unavailable"}. Public link
								sharing: {permissions.shareLink ? "permitted" : "unavailable"}.
								This app does not publish books.
							</Text>
							{entry.licence.evidenceUrl && (
								<Button
									size="sm"
									variant="secondary"
									onClick={() => void openUrl(entry.licence.evidenceUrl!)}
								>
									View licence evidence
								</Button>
							)}
						</div>
					) : panel === "collection" ? (
						<form
							className="flex flex-col gap-3"
							onSubmit={(e) => {
								e.preventDefault();
								collections.mutate(
									{
										id,
										collections: collection
											.split(",")
											.map((s) => s.trim())
											.filter(Boolean),
									},
									{ onSuccess: () => setPanel(null) },
								);
							}}
						>
							<Input
								aria-label="Collection names"
								placeholder="Fiction, Favourites…"
								value={collection}
								onChange={(e) => setCollection(e.target.value)}
							/>
							<Text size="caption" tone="secondary">
								Separate collection names with commas.
							</Text>
							<Button size="sm" disabled={collections.isPending}>
								Save collections
							</Button>
						</form>
					) : (
						<div className="flex flex-col gap-3">
							<Text size="footnote" className="whitespace-normal">
								This removes the library download. Your original file and Notes
								manuscripts are not changed.
							</Text>
							<Button
								size="sm"
								disabled={remove.isPending}
								onClick={() =>
									remove.mutate(
										{ id },
										{
											onSuccess: () => void navigate({ to: "/books/library" }),
										},
									)
								}
							>
								Remove book
							</Button>
						</div>
					)}
				</DialogContent>
			</Dialog>
			{(remove.isError || collections.isError || exporting.isError) && (
				<Text role="alert" tone="danger">
					{messageOf(remove.error ?? collections.error ?? exporting.error)}
				</Text>
			)}
		</section>
	);
}
