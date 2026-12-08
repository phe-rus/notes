import { IconButton } from "@notables/kernel/components/icon-button";
import { CheckIcon } from "@passui/icons/check";
import { CopyIcon } from "@passui/icons/copy";
import { GitBranchIcon } from "@passui/icons/git-branch";
import { HistoryIcon } from "@passui/icons/history";
import { MoreIcon } from "@passui/icons/more";
import { PlusIcon } from "@passui/icons/plus";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@passui/react/accordion";
import { Badge } from "@passui/react/badge";
import { Button } from "@passui/react/button";
import { copyText } from "@passui/react/clipboard";
import { cn } from "@passui/react/cn";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@passui/react/collapsible";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { Empty, EmptyDescription, EmptyTitle } from "@passui/react/empty";
import { Input } from "@passui/react/input";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from "@passui/react/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@passui/react/tabs";
import { Text } from "@passui/react/text";
import { toast } from "@passui/react/toast";
import { useSelector } from "@tanstack/react-store";
import { useEffect, useState } from "react";
import { messageOf } from "@/features/security/status";
import {
	historyChanges,
	historyLines,
	historyRequested,
	type OutlineHeading,
	readOutline,
	useNoteHistory,
} from "./history";
import { HistoryGraph } from "./history-graph";
import { noteFlushers } from "./note-lifecycle";
import { NoteOutline } from "./note-outline";
import { NotePublishing } from "./note-publishing";
import type { Artifact } from "./notebook";
import { revealedSensitiveNote } from "./sensitive";

type Props = {
	note: Artifact;
	className?: string;
};

/** The canvas versions timeline, with actions on the selected checkpoint. */
export function NoteHistory({ note, className }: Props) {
	const revealed = useSelector(revealedSensitiveNote);
	const concealed = note.sensitive && revealed !== note.id;
	const [open, setOpen] = useState(false);
	useEffect(() => {
		if (concealed) {
			setOpen(false);
			historyRequested.set(null);
		}
	}, [concealed]);
	const [outline, setOutline] = useState<OutlineHeading[]>([]);
	const [graphRoot, setGraphRoot] = useState<HTMLDivElement | null>(null);
	const onClose = () => {
		setOpen(false);
		historyRequested.set(null);
	};
	const [selected, setSelected] = useState<string | null>();
	const { versions, version, cursor, selectedId, keep, pin, restore, branch } =
		useNoteHistory({
			note,
			open: open && !concealed,
			selected,
			onRestore: onClose,
		});
	const busy =
		keep.isPending || pin.isPending || restore.isPending || branch.isPending;
	const error =
		versions.error ??
		cursor.error ??
		keep.error ??
		pin.error ??
		restore.error ??
		branch.error;
	const old = version.data;
	const changes = old ? historyChanges(old.text, note.text) : null;

	return (
		<Popover
			open={open && !concealed}
			placement="bottom-end"
			onOpenChange={async ({ open }) => {
				if (busy || concealed) return;
				if (!open) {
					onClose();
					return;
				}
				try {
					await noteFlushers.get(note.id)?.();
					setOutline(readOutline());
					setSelected(undefined);
					historyRequested.set(note.id);
					setOpen(true);
				} catch (error) {
					toast.error("Couldn’t open history", {
						description: messageOf(error),
					});
				}
			}}
			closeOnEscape={!busy}
			closeOnInteractOutside={!busy}
		>
			<PopoverTrigger
				render={
					<IconButton
						label="History"
						className={className}
						disabled={note.sensitive && revealed !== note.id}
					/>
				}
			>
				<HistoryIcon />
			</PopoverTrigger>
			<PopoverContent className="grid w-68! max-w-[calc(100vw-2rem)] gap-1.5 rounded-lg! p-2! [--squircle-radius:0.5rem]!">
				<div className="flex items-center justify-between gap-2 px-1">
					<div className="min-w-0">
						<PopoverTitle className="text-subheadline! font-semibold!">
							Details
						</PopoverTitle>
						<PopoverDescription className="sr-only">
							{note.name}
						</PopoverDescription>
					</div>
					<IconButton
						label="Done"
						className="size-6! [&_svg]:size-3.5!"
						disabled={busy}
						onClick={onClose}
					>
						<CheckIcon />
					</IconButton>
				</div>
				<Tabs defaultValue="versions" variant="solid" className="gap-2!">
					<TabsList className="w-full!" aria-label="Note details">
						<TabsTrigger
							value="versions"
							className="flex-1 px-2! data-selected:font-semibold"
						>
							Versions
						</TabsTrigger>
						<TabsTrigger
							value="outline"
							className="flex-1 px-2! data-selected:font-semibold"
						>
							Outline
						</TabsTrigger>
						<TabsTrigger
							value="publishing"
							className="flex-1 px-2! data-selected:font-semibold"
						>
							Publishing
						</TabsTrigger>
					</TabsList>
					<TabsContent value="versions" className="flex flex-col gap-2">
						{error && (
							<Text role="alert" size="caption" tone="danger">
								{messageOf(error)}
							</Text>
						)}
						<div className="max-h-[min(22rem,60vh)] overflow-y-auto rounded-md bg-surface glass-rim">
							<div ref={setGraphRoot} className="relative">
								<HistoryGraph
									root={graphRoot}
									versions={versions.data ?? []}
									cursor={cursor.data}
									selected={selectedId}
								/>
								<div className="px-2.5 ps-12">
									<Collapsible>
										<div
											data-history-node="current"
											className="flex min-h-7 items-center gap-1.5"
										>
											<Text
												size="caption"
												weight="medium"
												className="min-w-0 truncate"
												title={cursor.data?.branchName || "Current draft"}
											>
												Current draft
											</Text>
											<Badge className="px-1.5! py-0! text-caption2! font-medium! bg-accent-soft! text-accent-text!">
												Now
											</Badge>
											<Text
												as="span"
												size="caption"
												tone="secondary"
												className="ms-auto shrink-0 whitespace-nowrap tabular-nums"
											>
												{new Date(note.updatedAt).toLocaleTimeString([], {
													hour: "numeric",
													minute: "2-digit",
												})}
											</Text>
											<CollapsibleTrigger
												render={
													<IconButton
														label="Keep current version"
														className="size-5! [&_svg]:size-3!"
														disabled={busy}
													/>
												}
											>
												<PlusIcon />
											</CollapsibleTrigger>
										</div>
										<CollapsibleContent>
											<form
												className="flex gap-2 py-2"
												onSubmit={(event) => {
													event.preventDefault();
													const form = event.currentTarget;
													const label = new FormData(form).get("label");
													keep.mutate(typeof label === "string" ? label : "", {
														onSuccess: () => form.reset(),
													});
												}}
											>
												<Input
													name="label"
													aria-label="Version name"
													placeholder="Version name (optional)"
													maxLength={120}
													disabled={busy}
												/>
												<Button type="submit" size="sm" disabled={busy}>
													{keep.isPending ? "Saving…" : "Keep"}
												</Button>
											</form>
											{keep.isSuccess && (
												<Text role="status" size="caption" tone="secondary">
													Version kept.
												</Text>
											)}
										</CollapsibleContent>
									</Collapsible>
								</div>
								{versions.isPending && (
									<Text
										className="px-4 py-3"
										size="caption"
										tone="secondary"
										role="status"
									>
										Loading versions…
									</Text>
								)}
								{versions.data?.length === 0 && (
									<Empty className="p-4!">
										<EmptyTitle>No saved versions yet</EmptyTitle>
										<EmptyDescription>
											Keep a version now, or carry on writing for automatic
											checkpoints.
										</EmptyDescription>
									</Empty>
								)}
								<Accordion
									value={selectedId ? [selectedId] : []}
									onValueChange={(value) => setSelected(value[0] ?? null)}
								>
									{versions.data?.map((saved) => (
										<AccordionItem
											key={saved.id}
											value={saved.id}
											disabled={busy}
											className="relative border-0! px-2.5 ps-12 data-[state=open]:bg-accent/5"
										>
											<AccordionTrigger
												data-history-node={saved.id}
												className="min-h-7 gap-1.5! rounded-none! py-1! [&>svg]:hidden"
											>
												<Text
													as="span"
													size="caption"
													weight={
														selectedId === saved.id ? "semibold" : "normal"
													}
													truncate
												>
													{saved.history?.branchId &&
													saved.label === saved.history.branchName
														? saved.name
														: saved.label || saved.name}
												</Text>
												{saved.history?.branchId ? (
													<Badge
														variant="secondary"
														className="max-w-20 rounded-full! px-1.5! py-0! text-caption2! font-medium! text-sky-600 dark:text-sky-400"
													>
														<GitBranchIcon />
														<span className="truncate">
															{saved.history.branchName}
														</span>
													</Badge>
												) : (
													saved.kept && (
														<Badge
															variant="secondary"
															className="rounded-full! px-1.5! py-0! text-caption2! font-medium!"
														>
															Kept
														</Badge>
													)
												)}
												<Text
													as="span"
													size="caption"
													tone="secondary"
													className="ms-auto shrink-0 tabular-nums"
												>
													{saved.damaged
														? "Unreadable"
														: new Date(saved.capturedAt).toLocaleDateString(
																[],
																{
																	month: "short",
																	day: "numeric",
																},
															)}
												</Text>
											</AccordionTrigger>
											<AccordionContent className="pb-1.5!">
												{selectedId === saved.id && (
													<>
														<div className="mb-1 flex items-center justify-between gap-2">
															<Button
																size="xs"
																variant="ghost"
																className="h-5! gap-1! rounded-md! bg-fill/60! px-1.5! font-mono text-caption2! font-normal!"
																aria-label={`Copy version ${saved.id.slice(0, 7)}`}
																onClick={async () => {
																	if (await copyText(saved.id))
																		toast.success("Version ID copied");
																	else toast.error("Couldn’t copy version ID");
																}}
															>
																{saved.id.slice(0, 7)}
																<CopyIcon className="size-3!" />
															</Button>
															{changes && (
																<VersionChanges
																	added={changes.added}
																	removed={changes.removed}
																/>
															)}
														</div>
														{version.isPending && (
															<Text
																size="caption"
																tone="secondary"
																role="status"
															>
																Loading version…
															</Text>
														)}
														{version.error && (
															<Text size="caption" tone="danger" role="alert">
																{messageOf(version.error)} Your saved version is
																preserved.
															</Text>
														)}
														{old && (
															<Collapsible key={old.id}>
																<div className="flex items-center gap-1.5">
																	<Button
																		size="xs"
																		variant="secondary"
																		className="h-6! flex-1 rounded-md! bg-accent-soft! font-medium! text-accent-text!"
																		disabled={busy || version.isFetching}
																		onClick={() => restore.mutate()}
																	>
																		{restore.isPending
																			? "Restoring…"
																			: "Restore"}
																	</Button>
																	<CollapsibleTrigger
																		render={
																			<Button
																				size="xs"
																				variant="secondary"
																				className="h-6! flex-1 rounded-md! font-normal!"
																				disabled={busy}
																			/>
																		}
																	>
																		Compare
																	</CollapsibleTrigger>
																	<Popover
																		placement="bottom-end"
																		closeOnEscape={!busy}
																		closeOnInteractOutside={!busy}
																	>
																		<PopoverTrigger
																			render={
																				<IconButton
																					label="Branch from here"
																					className="size-6! rounded-md! [&_svg]:size-3.5!"
																					disabled={busy || version.isFetching}
																				/>
																			}
																		>
																			<GitBranchIcon />
																		</PopoverTrigger>
																		<PopoverContent className="w-60! rounded-lg! p-3! [--squircle-radius:0.5rem]!">
																			<PopoverTitle className="text-footnote!">
																				Branch from here
																			</PopoverTitle>
																			<PopoverDescription className="sr-only">
																				Name an alternate draft of this note.
																			</PopoverDescription>
																			<form
																				className="mt-2 flex flex-col gap-2"
																				onSubmit={(event) => {
																					event.preventDefault();
																					const name = new FormData(
																						event.currentTarget,
																					).get("branchName");
																					if (typeof name === "string")
																						branch.mutate(name);
																				}}
																			>
																				<Input
																					name="branchName"
																					aria-label="Branch name"
																					placeholder="Alternate draft"
																					required
																					maxLength={60}
																					disabled={busy}
																				/>
																				<Button
																					type="submit"
																					size="xs"
																					disabled={busy}
																				>
																					{branch.isPending
																						? "Creating…"
																						: "Create branch"}
																				</Button>
																				{branch.error && (
																					<Text
																						size="caption"
																						tone="danger"
																						role="alert"
																					>
																						{messageOf(branch.error)}
																					</Text>
																				)}
																			</form>
																		</PopoverContent>
																	</Popover>
																	<DropdownMenu placement="bottom-end">
																		<DropdownMenuTrigger
																			render={
																				<IconButton
																					label="Version options"
																					className="size-6! rounded-md! [&_svg]:size-3.5!"
																					disabled={busy}
																				/>
																			}
																		>
																			<MoreIcon />
																		</DropdownMenuTrigger>
																		<DropdownMenuContent>
																			<DropdownMenuItem
																				value="keep"
																				onSelect={() => pin.mutate(!old.kept)}
																			>
																				{old.kept
																					? "Allow automatic cleanup"
																					: "Keep forever"}
																			</DropdownMenuItem>
																		</DropdownMenuContent>
																	</DropdownMenu>
																</div>
																<CollapsibleContent>
																	<VersionComparison
																		current={note.text}
																		previous={old.text}
																	/>
																</CollapsibleContent>
															</Collapsible>
														)}
													</>
												)}
											</AccordionContent>
										</AccordionItem>
									))}
								</Accordion>
							</div>
						</div>
					</TabsContent>
					<TabsContent value="outline">
						<NoteOutline note={note} headings={outline} onClose={onClose} />
					</TabsContent>
					<TabsContent value="publishing">
						<NotePublishing sensitive={note.sensitive} />
					</TabsContent>
				</Tabs>
			</PopoverContent>
		</Popover>
	);
}

function VersionChanges({
	added,
	removed,
}: {
	added: number;
	removed: number;
}) {
	const total = added + removed;
	const additions = total ? Math.round((added / total) * 5) : 0;
	return (
		<div
			title={`${added} added words, ${removed} removed words compared with the saved version`}
			className="ms-auto flex items-center gap-1.5 tabular-nums"
		>
			<Text as="span" size="caption2" tone="success">
				+{added}
			</Text>
			<Text as="span" size="caption2" tone="danger">
				−{removed}
			</Text>
			<span aria-hidden className="flex gap-0.5">
				{[0, 1, 2, 3, 4].map((index) => (
					<span
						key={index}
						className={cn(
							"size-1 rounded-xs",
							total === 0
								? "bg-fill"
								: index < additions
									? "bg-success"
									: "bg-danger",
						)}
					/>
				))}
			</span>
		</div>
	);
}

function VersionComparison({
	current,
	previous,
}: {
	current: string;
	previous: string;
}) {
	return (
		<section
			className="mt-3 flex flex-col gap-3"
			aria-label="Version comparison"
		>
			{[
				{
					title: "Selected version",
					lines: historyLines(current, previous),
					tone: "danger",
				},
				{
					title: "Current draft",
					lines: historyLines(previous, current),
					tone: "success",
				},
			].map(({ title, lines, tone }) => (
				<section key={title}>
					<Text as="h3" size="caption" weight="semibold">
						{title}
					</Text>
					<div className="mt-1 whitespace-pre-wrap wrap-break-word">
						{lines.map((line, index) => (
							<Text
								key={`${index}:${line.text}`}
								size="caption"
								tone={
									line.changed
										? tone === "danger"
											? "danger"
											: "success"
										: "secondary"
								}
								className={
									line.changed ? "border-s-2 border-current ps-2" : undefined
								}
							>
								{line.text || "\u00a0"}
							</Text>
						))}
					</div>
				</section>
			))}
		</section>
	);
}
