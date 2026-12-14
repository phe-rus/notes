import { BookIcon } from "@passui/icons/book";
import { HeadphonesIcon } from "@passui/icons/headphones";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useRef, useState } from "react";
import { BookChapters } from "@/components/books/book-chapters";
import { CatalogueCover } from "@/components/books/catalogue-cover";
import { BOOKS_PAGE } from "@/components/books/styles";
import { FlatChoice } from "@/components/flat-choice";
import { readingTime } from "@/features/books/book";
import { catalogueItemQueryOptions } from "@/features/books/catalogue";
import {
	type BookSource,
	type CatalogItem,
	type LibraryEntry,
	useLibrary,
	useLibraryMutation,
} from "@/features/books/library";
import { messageOf } from "@/features/security/status";
import { toast } from "@/lib/toast";

export function CatalogueItem({
	source,
	item,
}: {
	source: BookSource;
	item: CatalogItem;
}) {
	const details = useQuery(catalogueItemQueryOptions(source, item));
	const publication = details.data ?? item;
	const { data: library } = useLibrary();
	const [format, setFormat] = useState<"epub" | "pdf">("epub");
	const downloadUrl =
		format === "pdf" ? publication.pdfDownloadUrl : publication.downloadUrl;
	const existing = library.entries.find(
		(entry) =>
			entry.sourceId === source.id &&
			entry.remoteId === item.remoteId &&
			entry.format === format,
	);
	const acquire = useLibraryMutation<LibraryEntry>("books_acquire");
	const navigate = useNavigate();
	useEffect(() => {
		if (!publication.downloadUrl && publication.pdfDownloadUrl)
			setFormat("pdf");
	}, [publication.downloadUrl, publication.pdfDownloadUrl]);
	const active = useRef(true);
	useEffect(() => {
		active.current = true;
		return () => {
			active.current = false;
		};
	}, []);
	const canonical = publication.canonicalUrl?.startsWith("https://")
		? publication.canonicalUrl
		: null;
	const open = (entry: LibraryEntry) => {
		void navigate({
			to: "/books/read/$id",
			params: { id: entry.id },
			search: {},
		});
	};
	const [more, setMore] = useState(false);
	const [tab, setTab] = useState<"chapters" | "characters" | "reviews">(
		"chapters",
	);
	const metadata = publication.metadata;
	const facts = [
		["Genre", metadata?.genres.slice(0, 2).join(" · ")],
		[
			existing?.format === "pdf" ? "Pages" : "Chapters",
			existing?.chapters.length.toLocaleString(),
		],
		[
			"Length",
			existing && existing.format !== "pdf"
				? `${existing.words.toLocaleString()} words · ${readingTime(existing.words)}`
				: metadata?.pages
					? `${metadata.pages.toLocaleString()} pages`
					: undefined,
		],
		["Language", metadata?.language],
		["Publisher", metadata?.publisher],
		["Published", metadata?.published],
	].filter((fact): fact is [string, string] => Boolean(fact[1]));
	const read = () => {
		if (existing) {
			open(existing);
			return;
		}
		void acquire
			.mutateAsync({ sourceId: source.id, item: publication, format })
			.then((entry) => {
				if (active.current) open(entry);
				else toast.success("Book added to Library.");
			})
			.catch((error) => {
				if (!active.current) toast.error(messageOf(error));
			});
	};
	return (
		<article className={cn(BOOKS_PAGE, "gap-9")}>
			<div className="grid items-start gap-6 md:grid-cols-[9rem_1fr]">
				<CatalogueCover
					source={source}
					item={publication}
					feature
					className="w-36"
				/>
				<div className="grid min-w-0 gap-2">
					<h1 className="m-0 font-serif text-2xl leading-tight font-medium">
						{publication.title || "Loading book…"}
					</h1>
					{publication.author && (
						<Text
							className="text-accent-text"
							size="subheadline"
							weight="medium"
						>
							{publication.author}
						</Text>
					)}
					<div className="flex flex-wrap items-center gap-2 pt-1.5">
						<Button
							size="sm"
							className="h-8 rounded-full px-3.5 text-footnote"
							disabled={
								(!existing && !downloadUrl) ||
								acquire.isPending ||
								details.isPending
							}
							onClick={read}
						>
							<BookIcon className="size-3.5" />
							{acquire.isPending ? "Preparing book…" : "Read"}
						</Button>
						<Button
							size="sm"
							variant="secondary"
							disabled
							title="Audio is not available for this edition"
							className="h-8 rounded-full px-3.5 text-footnote"
						>
							<HeadphonesIcon className="size-3.5" />
							Listen
						</Button>
					</div>
					{facts.length > 0 && (
						<dl className="m-0 flex flex-wrap gap-x-6 gap-y-3 pt-2">
							{facts.map(([label, value]) => (
								<div key={label} className="grid gap-1">
									<dt className="text-caption text-label-secondary">{label}</dt>
									<dd className="m-0 max-w-56 text-footnote">{value}</dd>
								</div>
							))}
						</dl>
					)}
					{metadata && metadata.genres.length > 2 && (
						<div className="flex flex-wrap gap-2 pt-2">
							{metadata.genres.slice(2, 10).map((genre) => (
								<span
									key={genre}
									className="rounded-full bg-fill/40 px-2.5 py-1 text-caption"
								>
									{genre}
								</span>
							))}
						</div>
					)}
					{publication.description && (
						<div className="max-w-prose pt-1.5 font-serif text-subheadline leading-relaxed text-label">
							<p
								className={
									more
										? "m-0 whitespace-pre-wrap"
										: "m-0 line-clamp-3 whitespace-pre-wrap"
								}
							>
								{publication.description}
							</p>
							{publication.description.length > 180 && (
								<button
									type="button"
									onClick={() => setMore(!more)}
									className="border-0 bg-transparent p-0 text-footnote font-semibold text-accent-text"
								>
									{more ? "less" : "more"}
								</button>
							)}
						</div>
					)}
					{details.isPending && (
						<Text role="status" size="footnote" tone="secondary">
							Loading book details…
						</Text>
					)}
					{details.isError && (
						<div className="flex flex-wrap items-center gap-2">
							<Text role="alert" tone="danger">
								{messageOf(details.error)}
							</Text>
							<Button
								size="sm"
								variant="secondary"
								onClick={() => void details.refetch()}
							>
								Try again
							</Button>
						</div>
					)}
					{acquire.isError && (
						<Text role="alert" tone="danger">
							{messageOf(acquire.error)}
						</Text>
					)}
				</div>
			</div>
			<section className="grid gap-4">
				<FlatChoice
					label="Book details"
					value={tab}
					options={[
						{ value: "chapters", label: "Chapters" },
						{ value: "characters", label: "Characters" },
						{ value: "reviews", label: "Reviews" },
					]}
					onChange={setTab}
				/>
				{tab === "chapters" &&
					(existing ? (
						<BookChapters bookId={existing.id} chapters={existing.chapters} />
					) : (
						<Text size="footnote" tone="secondary">
							Chapters will appear when this edition is in your Library.
						</Text>
					))}
				{tab === "characters" && (
					<Text size="footnote" tone="secondary">
						Character details are not available for this edition.
					</Text>
				)}
				{tab === "reviews" && (
					<Text size="footnote" tone="secondary">
						Ratings and reviews are not available for this edition.
					</Text>
				)}
			</section>
			<section className="grid justify-items-start gap-3">
				<Text size="caption" tone="secondary">
					{source.name}
					{publication.formats?.length
						? ` · ${publication.formats.join(" · ")}`
						: ""}
				</Text>
				{(publication.pdfDownloadUrl || publication.downloadUrl) && (
					<fieldset
						className="m-0 flex gap-2 border-0 p-0"
						aria-label="Book format"
					>
						{(["epub", "pdf"] as const)
							.filter((value) =>
								value === "pdf"
									? publication.pdfDownloadUrl
									: publication.downloadUrl,
							)
							.map((value) => (
								<Button
									key={value}
									size="xs"
									variant={format === value ? "default" : "secondary"}
									aria-pressed={format === value}
									disabled={acquire.isPending}
									onClick={() => setFormat(value)}
								>
									{value.toUpperCase()}
								</Button>
							))}
					</fieldset>
				)}
				{!details.isPending && !downloadUrl && !existing && (
					<Text size="footnote" tone="secondary">
						This edition has no supported public download. Check reading options
						at the source.
					</Text>
				)}
				{canonical && (
					<Button
						size="sm"
						variant="secondary"
						onClick={() =>
							void openUrl(canonical).catch(() =>
								toast.error("The source page could not be opened."),
							)
						}
					>
						Open source
					</Button>
				)}
				{publication.licence.statement && (
					<div className="grid gap-1">
						<Text size="caption" weight="semibold">
							Source rights statement
						</Text>
						<Text
							size="caption"
							tone="secondary"
							className="whitespace-pre-wrap"
						>
							{publication.licence.statement}
						</Text>
					</div>
				)}
			</section>
		</article>
	);
}
