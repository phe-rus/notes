import { PlusIcon } from "@passui/icons/plus";
import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Group, Row } from "@/components/books/book-form";
import { MATTER_KEY } from "@/features/books/book";
import {
	type Artifact,
	type BookConfig,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

type Slot = { id: string; label: string };

/** Pages that come before the story, in the order a reader meets them. */
const FRONT: Slot[] = [
	{ id: "dedication", label: "Dedication" },
	{ id: "epigraph", label: "Epigraph" },
	{ id: "foreword", label: "Foreword" },
];
/** Pages that come after it. */
const BACK: Slot[] = [
	{ id: "acknowledgments", label: "Acknowledgments" },
	{ id: "aboutAuthor", label: "About the author" },
	{ id: "alsoBy", label: "Also by this author" },
];

/** What the copyright page says when the author has not written one, from the book's own details. */
function copyrightText(book: BookConfig) {
	const year = new Date().getFullYear();
	const lines = [`© ${year} ${book.penName || "the author"}`];
	if (book.originality?.basis === "publicDomain")
		lines.push(
			`A public domain work${book.originality.source ? `, from ${book.originality.source}` : ""}.`,
		);
	if (book.originality?.basis === "permission")
		lines.push(
			`Used with permission${book.originality.source ? `: ${book.originality.source}` : ""}.`,
		);
	for (const credit of book.credits) lines.push(credit.text);
	return lines.join(" · ");
}

/**
 * The pages around the story. The title page and a plain copyright page come from the book's
 * details; every other page is a note the author writes, placed here in its fixed spot. They
 * live as ordinary notes in the book folder, marked so they are published but never numbered
 * as chapters.
 */
export function BookMatter({
	folder,
	artifacts,
}: {
	folder: Artifact;
	artifacts: Artifact[];
}) {
	const book = folder.book as BookConfig;
	const client = useQueryClient();
	const navigate = useNavigate();
	const mine = artifacts.filter(
		(a) =>
			a.parentId === folder.id &&
			a.kind === "file" &&
			typeof a.props[MATTER_KEY] === "string",
	);
	const at = (slot: string) => mine.filter((a) => a.props[MATTER_KEY] === slot);
	const make = useMutation({
		mutationFn: async (args: { slot: string; name: string }) =>
			(await invokeCommand("create_matter", {
				args: { bookId: folder.id, ...args },
			})) as Artifact,
		onSuccess: async (made) => {
			await refreshNotebook(client);
			void navigate({ to: "/$id", params: { id: made.id } });
		},
	});
	const remove = useMutation({
		mutationFn: (id: string) =>
			invokeCommand<void>("delete_artifact", { args: { id } }),
		onSuccess: () => refreshNotebook(client),
	});

	const page = (note: Artifact, label = ""): ReactNode => (
		<div className="flex min-w-0 grow items-center justify-end gap-3">
			<Link
				to="/$id"
				params={{ id: note.id }}
				className="min-w-0 truncate text-subheadline text-label-secondary no-underline"
			>
				{note.name === label ? "Open" : note.name}
			</Link>
			<span className="shrink-0 text-footnote text-label-tertiary tabular-nums">
				{note.words.toLocaleString()} words
			</span>
			<Button
				type="button"
				variant="ghost"
				size="icon-xs"
				className="shrink-0 rounded-full text-danger!"
				aria-label={`Remove ${note.name}`}
				title="Moves it to Recently deleted"
				disabled={remove.isPending}
				onClick={() => remove.mutate(note.id)}
			>
				<TrashIcon className="size-3.5" />
			</Button>
		</div>
	);
	const add = (slot: string, name: string, label = "Add") => (
		<Button
			type="button"
			variant="ghost"
			size="xs"
			className="rounded-full font-normal! text-label-secondary"
			disabled={make.isPending}
			onClick={() => make.mutate({ slot, name })}
		>
			<PlusIcon className="size-3.5" />
			{label}
		</Button>
	);
	const slots = (list: Slot[]) =>
		list.map((slot) => {
			const note = at(slot.id)[0];
			return (
				<Row key={slot.id} label={slot.label}>
					{note ? page(note, slot.label) : add(slot.id, slot.label)}
				</Row>
			);
		});
	const extras = (place: "front" | "back") => (
		<>
			{at(place).map((note) => (
				<Row key={note.id} label="Page">
					{page(note)}
				</Row>
			))}
			<Row label="Another page">{add(place, "Untitled page")}</Row>
		</>
	);

	const copyright = at("copyright")[0];
	return (
		<div className="grid max-w-xl gap-5">
			<Text size="footnote" tone="secondary" className="px-1">
				Pages around the story, published in this order. They are notes in the
				book's folder, so you write them like any other note.
			</Text>

			<div className="grid gap-2">
				<Text size="subheadline" weight="semibold" className="px-1">
					Before the story
				</Text>
				<Group>
					<Row label="Title page">
						<Text
							size="subheadline"
							tone="secondary"
							className="text-end text-label-tertiary"
						>
							Made from the title, subtitle and your author name
						</Text>
					</Row>
					{copyright ? (
						<Row label="Copyright">{page(copyright, "Copyright")}</Row>
					) : (
						<Row label="Copyright" stack>
							<div className="grid gap-2">
								<Text size="subheadline" tone="secondary">
									{copyrightText(book)}
								</Text>
								<div>{add("copyright", "Copyright", "Write my own")}</div>
							</div>
						</Row>
					)}
					{slots(FRONT)}
					{extras("front")}
				</Group>
			</div>

			<div className="grid gap-2">
				<Text size="subheadline" weight="semibold" className="px-1">
					After the story
				</Text>
				<Group>
					{slots(BACK)}
					{extras("back")}
				</Group>
			</div>
		</div>
	);
}
