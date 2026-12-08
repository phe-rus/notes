import { Button, buttonVariants } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useBook, useSetChapter } from "@/features/books/book";

export const Route = createFileRoute("/_notes/books/book/$id")({
	staticData: { title: "Library" },
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { data } = useBook(id);
	const setChapter = useSetChapter();

	if (!data)
		return (
			<article className="p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>This book is not available</EmptyTitle>
						<EmptyDescription>
							The reader opens books from your library.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</article>
		);

	const { book, chapters, words } = data;
	const config = book.book;
	let lastVolume: string | null = null;

	return (
		<article className="mx-auto grid max-w-2xl gap-4 p-4">
			<header className="grid gap-1">
				<Text as="h2" size="title2" weight="semibold" className="font-serif">
					{config?.title}
				</Text>
				{config?.penName && (
					<Text className="text-muted-foreground">by {config.penName}</Text>
				)}
				{config?.synopsis && <Text>{config.synopsis}</Text>}
				<div>
					<Link
						to="/books/read/$id"
						params={{ id }}
						className={buttonVariants({ size: "sm" })}
					>
						Read
					</Link>
				</div>
				<Text size="footnote" className="text-muted-foreground">
					{chapters.length} chapters · {words.toLocaleString()} words
				</Text>
			</header>
			<ol className="grid list-none gap-1 p-0">
				{chapters.map(({ note, ready, volume }) => {
					const heading =
						volume && volume.id !== lastVolume ? volume.name : null;
					lastVolume = volume?.id ?? null;
					return (
						<li key={note.id} className="grid gap-1">
							{heading && (
								<Text weight="semibold" className="mt-3">
									{heading}
								</Text>
							)}
							<div className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/60">
								<Link
									to="/books/read/$id"
									params={{ id }}
									search={{ c: note.id }}
									className="min-w-0 grow truncate"
								>
									{note.name}
								</Link>
								<Text size="footnote" className="text-muted-foreground">
									{note.words.toLocaleString()} words
								</Text>
								<Button
									size="sm"
									variant={ready ? "secondary" : "ghost"}
									disabled={setChapter.isPending}
									aria-label={`${note.name} is ${ready ? "ready" : "a draft"}`}
									onClick={() =>
										setChapter.mutate({
											id: note.id,
											chapterState: ready ? "draft" : "ready",
										})
									}
								>
									{ready ? "Ready" : "Draft"}
								</Button>
							</div>
						</li>
					);
				})}
			</ol>
			{chapters.length === 0 && (
				<Text className="text-muted-foreground">
					Add notes to the folder and they become chapters.
				</Text>
			)}
		</article>
	);
}
