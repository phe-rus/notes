import { IconButton } from "@notables/kernel/components/icon-button";
import { CopyIcon } from "@passui/icons/copy";
import { GitBranchIcon } from "@passui/icons/git-branch";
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
import { Text } from "@passui/react/text";
import { useState } from "react";
import { messageOf } from "@/features/security/status";
import { toast } from "@/lib/toast";
import { historyChanges, type useNoteHistory } from "./history";
import { HistoryGraph } from "./history-graph";
import type { Artifact } from "./notebook";
import { VersionChanges, VersionComparison } from "./version-diff";

type VersionsProps = {
	note: Artifact;
	history: ReturnType<typeof useNoteHistory>;
	onSelect: (id: string | null) => void;
	busy: boolean;
	error: unknown;
};

/** The Versions tab: connected timeline of checkpoints with actions on the selected one. */
export function NoteVersions({
	note,
	history,
	onSelect,
	busy,
	error,
}: VersionsProps) {
	const { versions, version, cursor, selectedId, keep, pin, restore, branch } =
		history;
	const [graphRoot, setGraphRoot] = useState<HTMLDivElement | null>(null);
	const old = version.data;
	const changes = old ? historyChanges(old.text, note.text) : null;
	return (
		<>
			{error && (
				<Text role="alert" size="caption" tone="danger">
					{messageOf(error)}
				</Text>
			)}
			<div className="max-h-[min(22rem,60vh)] overflow-y-auto rounded-xl bg-surface glass-rim">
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
								className="flex min-h-9 items-center gap-1.5"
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
						onValueChange={(value) => onSelect(value[0] ?? null)}
					>
						{versions.data?.map((saved) => (
							<AccordionItem
								key={saved.id}
								value={saved.id}
								disabled={busy}
								className="relative border-0! px-3 ps-12 data-[state=open]:bg-accent/5"
							>
								<AccordionTrigger
									data-history-node={saved.id}
									className="min-h-9 gap-1.5! rounded-none! py-2! [&>svg]:hidden"
								>
									<Text
										as="span"
										size="caption"
										weight={selectedId === saved.id ? "semibold" : "normal"}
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
											: new Date(saved.capturedAt).toLocaleDateString([], {
													month: "short",
													day: "numeric",
												})}
									</Text>
								</AccordionTrigger>
								<AccordionContent className="pb-1.5!">
									{selectedId === saved.id && (
										<>
											<div className="mb-1 flex items-center justify-between gap-2">
												<Button
													size="xs"
													variant="ghost"
													className="details-compact-action h-5! gap-1! rounded-md! bg-fill/60! px-1.5! font-mono text-caption2! font-normal!"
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
												<Text size="caption" tone="secondary" role="status">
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
															className="details-compact-action h-6! flex-1 rounded-md! bg-accent-soft! font-medium! text-accent-text!"
															disabled={busy || version.isFetching}
															onClick={() => restore.mutate()}
														>
															{restore.isPending ? "Restoring…" : "Restore"}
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
		</>
	);
}
