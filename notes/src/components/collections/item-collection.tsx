import { cn } from "@passui/react/cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { useSelector } from "@tanstack/react-store";
import { useRef } from "react";
import { PhoneCollection } from "@/components/collections/phone-collection";
import {
	ALL_NOTES_ID,
	type Artifact,
	useArtifacts,
} from "@/features/notebooks/notebook";
import {
	NotebookFolderCard,
	NotebookNoteCard,
} from "@/features/notebooks/notebook-note-card";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";
import { messageOf } from "@/features/security/status";
import { preferences } from "@/features/settings/preferences";
import { toast } from "@/lib/toast";
import { setLifting } from "@/lib/touch-lift";
import { usePhone } from "@/lib/use-phone";

type Props = { artifacts: Artifact[]; folderId: string };

export function ItemCollection({ artifacts, folderId }: Props) {
	const order = useSelector(preferences, (prefs) => prefs.galleryOrder);
	const chosenView = useSelector(preferences, (prefs) => prefs.collectionView);
	const { move } = useArtifacts();
	const phone = usePhone();
	const view = phone ? chosenView : "gallery";
	const dragging = useRef<{
		id: string;
		x: number;
		y: number;
		ready: boolean;
		timer: ReturnType<typeof setTimeout> | undefined;
		moving: boolean;
	} | null>(null);
	const suppressClick = useRef(false);
	const gallery = useRef<HTMLDivElement>(null);
	const atRoot = folderId === ALL_NOTES_ID;
	const folder = artifacts.find((a) => a.id === folderId);
	const items = artifacts.filter(
		(item) =>
			item.id !== ALL_NOTES_ID &&
			(atRoot
				? item.parentId === null || item.parentId === ALL_NOTES_ID
				: item.parentId === folderId),
	);
	if (order === "newest") items.sort((a, b) => b.updatedAt - a.updatedAt);

	const reorder = (
		id: string,
		parentId: string | null,
		beforeId: string | null,
	) => {
		move.mutate(
			{ id, parentId, beforeId },
			{
				onError: (error) =>
					toast.error("Couldn't arrange items", {
						description: messageOf(error),
					}),
			},
		);
	};

	return (
		<>
			{phone && !atRoot && folder && (
				<PhoneCollection artifacts={artifacts} folder={folder} />
			)}
			{!(phone && !atRoot && folder) && (
				<div
					className={cn(
						"px-5 pt-4 pb-10",
						!atRoot && folder && "max-md:hidden",
					)}
				>
					{items.length === 0 ? (
						<Empty>
							<EmptyHeader>
								<EmptyTitle>Nothing here yet</EmptyTitle>
								<EmptyDescription>Notes you add show up here.</EmptyDescription>
							</EmptyHeader>
						</Empty>
					) : view === "list" ? (
						<div className="grid gap-1">
							{items.map((item) => (
								<NotebookNoteRow
									key={item.id}
									artifact={item}
									where={undefined}
								/>
							))}
						</div>
					) : (
						<div
							ref={gallery}
							className="flex flex-wrap items-start gap-x-6 gap-y-3"
						>
							{items.map((item, index) => (
								// biome-ignore lint/a11y/noStaticElementInteractions: pointer arrangement supplements the native link and keyboard reorder shortcut
								<div
									key={item.id}
									data-gallery-item={item.id}
									className={`min-w-0 shrink-0 select-none rounded-xl data-[dragging]:opacity-50 data-[drop=before]:shadow-[-2px_0_0_var(--color-accent)] data-[drop=after]:shadow-[2px_0_0_var(--color-accent)] ${item.kind === "folder" ? "w-26" : "w-33"}`}
									onDragStart={(event) => event.preventDefault()}
									onPointerDown={(event) => {
										if (
											order === "manual" &&
											event.button === 0 &&
											!move.isPending
										) {
											const touch = event.pointerType === "touch";
											const node = event.currentTarget;
											const entry = {
												id: item.id,
												x: event.clientX,
												y: event.clientY,
												moving: false,
												ready: !touch,
												timer: undefined as
													| ReturnType<typeof setTimeout>
													| undefined,
											};
											dragging.current = entry;
											if (touch) {
												// A finger must rest first, so a swipe still scrolls the page.
												entry.timer = setTimeout(() => {
													entry.ready = true;
													navigator.vibrate?.(12);
													node.dataset.dragging = "";
													setLifting(true);
													const done = () => setLifting(false);
													node.addEventListener("pointerup", done, {
														once: true,
													});
													node.addEventListener("pointercancel", done, {
														once: true,
													});
												}, 320);
											}
										}
									}}
									onPointerMove={(event) => {
										const drag = dragging.current;
										if (!drag || drag.id !== item.id) return;
										if (!drag.ready) {
											// Moved before the hold finished: it is a scroll.
											if (
												Math.hypot(
													event.clientX - drag.x,
													event.clientY - drag.y,
												) > 8
											) {
												clearTimeout(drag.timer);
												dragging.current = null;
											}
											return;
										}
										if (
											!drag.moving &&
											Math.hypot(
												event.clientX - drag.x,
												event.clientY - drag.y,
											) < 6
										)
											return;
										drag.moving = true;
										event.preventDefault();
										event.currentTarget.setPointerCapture(event.pointerId);
										event.currentTarget.dataset.dragging = "";
										for (const marker of gallery.current?.querySelectorAll(
											"[data-drop]",
										) ?? [])
											marker.removeAttribute("data-drop");
										const target = document
											.elementFromPoint(event.clientX, event.clientY)
											?.closest<HTMLElement>("[data-gallery-item]");
										if (
											target &&
											gallery.current?.contains(target) &&
											target !== event.currentTarget
										) {
											const box = target.getBoundingClientRect();
											target.dataset.drop =
												event.clientX < box.left + box.width / 2
													? "before"
													: "after";
										}
									}}
									onPointerUp={(event) => {
										const drag = dragging.current;
										clearTimeout(drag?.timer);
										dragging.current = null;
										delete event.currentTarget.dataset.dragging;
										if (!drag?.moving) return;
										suppressClick.current = true;
										setTimeout(() => {
											suppressClick.current = false;
										}, 0);
										const target =
											gallery.current?.querySelector<HTMLElement>(
												"[data-drop]",
											);
										const targetIndex = items.findIndex(
											(entry) => entry.id === target?.dataset.galleryItem,
										);
										const before = target
											? items[
													targetIndex +
														(target.dataset.drop === "after" ? 1 : 0)
												]
											: undefined;
										target?.removeAttribute("data-drop");
										const over = document.elementFromPoint(
											event.clientX,
											event.clientY,
										);
										if (
											!over ||
											!gallery.current?.contains(over) ||
											(!target && event.currentTarget.contains(over))
										)
											return;
										if (before?.id !== drag.id)
											reorder(
												drag.id,
												before
													? before.parentId
													: (items.at(-1)?.parentId ?? item.parentId),
												before?.id ?? null,
											);
									}}
									onPointerCancel={(event) => {
										clearTimeout(dragging.current?.timer);
										dragging.current = null;
										delete event.currentTarget.dataset.dragging;
										for (const marker of gallery.current?.querySelectorAll(
											"[data-drop]",
										) ?? [])
											marker.removeAttribute("data-drop");
									}}
									onClickCapture={(event) => {
										if (suppressClick.current) {
											event.preventDefault();
											event.stopPropagation();
										}
									}}
									onKeyDown={(event) => {
										if (
											order !== "manual" ||
											move.isPending ||
											!event.altKey ||
											!event.shiftKey ||
											!["ArrowLeft", "ArrowRight"].includes(event.key)
										)
											return;
										event.preventDefault();
										if (event.key === "ArrowLeft" && index > 0)
											reorder(
												item.id,
												items[index - 1].parentId,
												items[index - 1].id,
											);
										if (event.key === "ArrowRight" && index < items.length - 1)
											reorder(
												item.id,
												items[index + 1].parentId,
												items[index + 2]?.id ?? null,
											);
									}}
								>
									{item.kind === "folder" ? (
										<NotebookFolderCard
											artifact={item}
											contents={artifacts.filter(
												(child) => child.parentId === item.id,
											)}
											where={undefined}
										/>
									) : (
										<NotebookNoteCard artifact={item} where={undefined} />
									)}
								</div>
							))}
						</div>
					)}
				</div>
			)}
		</>
	);
}
