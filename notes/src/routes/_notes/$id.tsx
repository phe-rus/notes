import { LockIcon } from "@passui/icons/lock";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@passui/react/tabs";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { BookCover } from "@/components/books/book-cover";
import { BookOverview, BookPublishing } from "@/components/books/book-details";
import { BookExport } from "@/components/books/book-export";
import { CoverPicker } from "@/components/books/book-form";
import { Manuscript, UNITS } from "@/components/books/book-manuscript";
import { BookMatter } from "@/components/books/book-matter";
import { BookPreview } from "@/components/books/book-preview";
import { FolderCollection } from "@/components/collections/folder-collection";
import { NoteProperties } from "@/components/collections/note-properties";
import { NotebookEditor } from "@/components/editor/notebook-editor";
import { BOOK_KINDS, contentsOf, useSetBook } from "@/features/books/book";
import { useBookDraft } from "@/features/books/book-draft";
import { NoteBacklinks } from "@/features/notebooks/connections";
import { InvoiceBar } from "@/features/notebooks/invoice-bar";
import {
	clearNotebookReveal,
	enterNotebookItem,
	itemSearchSchema,
	loadNotebookItem,
} from "@/features/notebooks/item";
import { NoteLook } from "@/features/notebooks/note-look";
import { NoteStartAs } from "@/features/notebooks/note-start-as";
import { NoteSummary } from "@/features/notebooks/note-summary";
import {
	artifactBodyQueryOptions,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import {
	revealedSensitiveNote,
	useConcealed,
} from "@/features/notebooks/sensitive";
import { checkLock, lockStateQuery } from "@/features/security/lock";
import { messageOf } from "@/features/security/status";
import { UnlockPad } from "@/features/security/unlock-pad";

export const Route = createFileRoute("/_notes/$id")({
	validateSearch: itemSearchSchema,
	loader: async ({ context, params }) => {
		if (!(await loadNotebookItem(context.queryClient, params.id)))
			throw notFound();
	},
	onEnter: ({ context, params }) =>
		enterNotebookItem(context.queryClient, params.id),
	onStay: ({ context, params }) =>
		enterNotebookItem(context.queryClient, params.id),
	onLeave: clearNotebookReveal,
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { book } = Route.useSearch();
	const artifacts = useListedArtifacts();
	const note = artifacts.find((item) => item.id === id);
	const concealed = useConcealed(note ?? { id, sensitive: true });
	const lock = useQuery({ ...lockStateQuery, enabled: !!note && concealed });
	const body = useQuery({
		...artifactBodyQueryOptions(id),
		enabled: note?.kind === "file" && !concealed,
	});
	const onReveal = () => revealedSensitiveNote.set(id);
	const onUnlock = async (secret: string) => {
		const { ok, wait } = await checkLock(secret);
		if (ok) {
			onReveal();
			return null;
		}
		return wait > 0
			? `Too many tries. Wait ${wait} seconds.`
			: lock.data?.kind === "passcode"
				? "Wrong passcode"
				: "Wrong password";
	};
	const draft = useBookDraft(note?.book && book && !concealed ? note : null);
	const setBook = useSetBook();
	if (!note) return null;
	const folder = note;
	const config = note.book;
	const { chapters, words } = config
		? contentsOf(artifacts, note)
		: { chapters: [], words: 0 };
	const kind = BOOK_KINDS.find((k) => k.value === config?.kind)?.label;
	const ready = chapters.filter((c) => c.ready).length;
	const unit = UNITS[config?.kind ?? "novel"] ?? UNITS.novel;

	return (
		<article
			key={id}
			aria-label={concealed ? "Sensitive item" : note.name}
			className="h-full min-h-0"
		>
			{concealed ? (
				lock.isPending ? null : lock.data?.kind ? (
					<div className="grid min-h-full place-items-center px-6 py-16">
						<UnlockPad
							kind={lock.data.kind}
							title={
								lock.data.kind === "passcode"
									? "Enter passcode"
									: "Enter password"
							}
							hint="This item is sensitive"
							onSubmit={onUnlock}
						/>
					</div>
				) : (
					<Empty className="min-h-full px-6 py-20">
						<LockIcon aria-hidden className="size-7 text-label-secondary" />
						<EmptyHeader>
							<EmptyTitle>
								Sensitive {note.kind === "file" ? "note" : "folder"}
							</EmptyTitle>
							<EmptyDescription>
								Hidden from previews, search and readable files. Reveal to read
								or edit this item. Set a passcode in Settings to lock it.
							</EmptyDescription>
						</EmptyHeader>
						<Button autoFocus variant="secondary" onClick={onReveal}>
							Reveal
						</Button>
					</Empty>
				)
			) : note.kind === "folder" ? (
				<section aria-label={note.name}>
					{note.book && book && config ? (
						<div className="min-h-0 grow overflow-y-auto px-8 pt-12 pb-12">
							<div className="mx-auto grid max-w-3xl gap-7">
								<div className="flex items-center gap-5">
									<CoverPicker
										label="Change the cover"
										hasImage={Boolean(config.coverBlobId)}
										onPick={(coverBlobId) =>
											setBook.mutate({
												id: folder.id,
												book: { ...config, coverBlobId },
											})
										}
										onClear={() =>
											setBook.mutate({
												id: folder.id,
												book: { ...config, coverBlobId: null },
											})
										}
									>
										<BookCover
											title={config.title || folder.name}
											author={config.penName || undefined}
											imageId={config.coverBlobId}
											className="w-20 shrink-0"
										/>
									</CoverPicker>
									<div className="grid min-w-0 gap-1 pb-1">
										<h1 className="m-0 truncate font-serif text-2xl leading-tight font-medium">
											{config.title || folder.name}
										</h1>
										{config.subtitle && (
											<Text size="subheadline" tone="secondary" truncate>
												{config.subtitle}
											</Text>
										)}
										<Text size="footnote" tone="secondary">
											{[
												kind,
												`${chapters.length.toLocaleString()} ${chapters.length === 1 ? unit[0] : unit[1]}, ${ready} ready`,
												`${words.toLocaleString()} words`,
											].join(" · ")}
										</Text>
									</div>
								</div>
								<Tabs defaultValue="overview" variant="line">
									<TabsList>
										<TabsTrigger value="overview">Overview</TabsTrigger>
										<TabsTrigger value="manuscript">Manuscript</TabsTrigger>
										<TabsTrigger value="matter">Front and back</TabsTrigger>
										<TabsTrigger value="publishing">Publishing</TabsTrigger>
										<TabsTrigger value="preview">Preview</TabsTrigger>
									</TabsList>
									<TabsContent value="overview" className="pt-6">
										<BookOverview draft={draft} />
									</TabsContent>
									<TabsContent value="matter" className="pt-6">
										<BookMatter folder={folder} artifacts={artifacts} />
									</TabsContent>
									<TabsContent value="publishing" className="pt-6">
										<div className="grid max-w-2xl gap-6">
											<BookExport folder={folder} artifacts={artifacts} />
											<BookPublishing
												draft={draft}
												ready={ready}
												total={chapters.length}
											/>
										</div>
									</TabsContent>
									<TabsContent value="preview" className="pt-6">
										<BookPreview
											folder={folder}
											artifacts={artifacts}
											book={draft.book}
										/>
									</TabsContent>
									<TabsContent value="manuscript" className="pt-6">
										<Manuscript folder={folder} artifacts={artifacts} />
									</TabsContent>
								</Tabs>
							</div>
						</div>
					) : (
						<FolderCollection key={id} folder={note} artifacts={artifacts} />
					)}
				</section>
			) : body.isError ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Couldn't open this note</EmptyTitle>
						<EmptyDescription>{messageOf(body.error)}</EmptyDescription>
					</EmptyHeader>
					<Button variant="secondary" onClick={() => void body.refetch()}>
						Try again
					</Button>
				</Empty>
			) : body.data !== undefined ? (
				<NotebookEditor
					key={id}
					note={note}
					body={body.data}
					footer={
						note.text.trim() === "" && !note.sensitive ? (
							<NoteStartAs note={note} />
						) : undefined
					}
					header={
						<>
							<NoteLook note={note} />
							<NoteBacklinks note={note} />
							<InvoiceBar note={note} />
							<NoteSummary note={note} />
							<NoteProperties
								note={note}
								folder={artifacts.find((a) => a.id === note.parentId)}
							/>
						</>
					}
				/>
			) : (
				<Text role="status" tone="secondary" className="px-6 py-16">
					Opening note…
				</Text>
			)}
		</article>
	);
}
