import { Button } from "@passui/react/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@passui/react/dialog";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useRef, useState } from "react";
import { BookCover } from "@/components/books/book-cover";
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
	onClose,
}: {
	source: BookSource;
	item: CatalogItem;
	onClose: () => void;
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
		onClose();
		void navigate({ to: "/books/book/$id", params: { id: entry.id } });
	};
	return (
		<Dialog
			open
			onOpenChange={({ open }) => {
				if (!open) onClose();
			}}
		>
			<DialogContent className="mx-4 w-[calc(100%-2rem)] max-w-2xl rounded-2xl p-5">
				<div className="grid items-start gap-5 sm:grid-cols-[8rem_1fr]">
					<BookCover
						title={publication.title}
						author={publication.author}
						feature
						className="w-28"
					/>
					<div className="grid min-w-0 gap-3">
						<div className="grid gap-1">
							<DialogTitle className="font-serif text-2xl leading-tight">
								{publication.title}
							</DialogTitle>
							<DialogDescription>
								{publication.author || source.name}
							</DialogDescription>
						</div>
						<Text size="caption" tone="secondary">
							{source.name}
							{publication.formats?.length
								? ` · ${publication.formats.join(" · ")}`
								: ""}
						</Text>
						{details.isPending ? (
							<Text role="status" size="footnote">
								Checking available formats…
							</Text>
						) : details.isError ? (
							<div className="grid justify-items-start gap-2">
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
						) : (
							<>
								{publication.description && (
									<Text
										size="footnote"
										className="max-h-36 overflow-y-auto whitespace-pre-wrap"
									>
										{publication.description}
									</Text>
								)}
								{(publication.pdfDownloadUrl || publication.downloadUrl) && (
									<fieldset className="flex gap-2" aria-label="Book format">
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
								{!downloadUrl && !existing && (
									<Text size="footnote" tone="secondary">
										This edition has no supported public download in this
										format. Check its reading options at the source.
									</Text>
								)}
								<div className="flex flex-wrap gap-2">
									{existing ? (
										<Button size="sm" onClick={() => open(existing)}>
											Open in Library
										</Button>
									) : (
										<Button
											size="sm"
											disabled={!downloadUrl || acquire.isPending}
											onClick={() =>
												void acquire
													.mutateAsync({
														sourceId: source.id,
														item: publication,
														format,
													})
													.then((entry) => {
														if (active.current) open(entry);
														else toast.success("Book added to Library.");
													})
													.catch((error) => {
														if (!active.current) toast.error(messageOf(error));
													})
											}
										>
											{acquire.isPending
												? "Adding to Library…"
												: `Add ${format.toUpperCase()} to Library`}
										</Button>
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
								</div>
								{publication.licence.statement && (
									<div className="grid gap-1">
										<Text size="caption" weight="semibold">
											Source rights statement
										</Text>
										<Text
											size="caption"
											tone="secondary"
											className="max-h-20 overflow-y-auto whitespace-pre-wrap"
										>
											{publication.licence.statement}
										</Text>
									</div>
								)}
							</>
						)}
						{acquire.isError && (
							<Text role="alert" tone="danger">
								{messageOf(acquire.error)}
							</Text>
						)}
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
