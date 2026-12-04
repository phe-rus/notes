// Desktop app (Tauri, native window chrome) · Large (over 1400 px) · a book chapter open in the editor.
// Inspiration, not imitation: Apple Notes (tree, paper, calm writing) and ZCode (one tree,
// one inset pane, chips, a sectioned side panel). Our own touch: the tree carries publish state.
// Placeholder content throughout.
import { BookIcon } from "@passui/icons/book";
import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { ChecklistIcon } from "@passui/icons/checklist";
import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { PenIcon } from "@passui/icons/pen";
import { AttachmentIcon } from "@passui/icons/attachment";
import { FolderIcon } from "@passui/icons/folder";
import { FolderAddIcon } from "@passui/icons/folder-add";
import { HistoryIcon } from "@passui/icons/history";
import { ChaptersIcon } from "@passui/icons/chapters";
import { LockIcon } from "@passui/icons/lock";
import { MoreIcon } from "@passui/icons/more";
import { NoteIcon } from "@passui/icons/note";
import { EditIcon } from "@passui/icons/edit";
import { SearchIcon } from "@passui/icons/search";
import { SettingsIcon } from "@passui/icons/settings";
import { SidebarIcon } from "@passui/icons/sidebar";
import { TextBoldIcon } from "@passui/icons/text-bold";
import { TextItalicIcon } from "@passui/icons/text-italic";
import { TrashIcon } from "@passui/icons/trash";
import { WalletIcon } from "@passui/icons/wallet";
import { Button } from "@passui/react/button";
import {
	Sidebar,
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import type { ComponentType, ReactNode } from "react";

type Row = {
	depth: number;
	label: string;
	icon: ComponentType<{ className?: string }>;
	/** Folders and books open; leaves do not. */
	disclosure?: "open" | "closed";
	/** Folders are tinted and filled, like Apple's sidebar glyphs. */
	tint?: boolean;
	time?: string;
	/** Publish state, shown as a dot: published, or changed since publishing. */
	state?: "published" | "changed";
	active?: boolean;
};

// One tree: folders hold notes, a book holds its chapters.
const tree: Row[] = [
	{ depth: 0, label: "Fiction", icon: FolderIcon, tint: true, disclosure: "open" },
	{ depth: 1, label: "The Salt Road", icon: BookIcon, disclosure: "open", time: "2m" },
	{ depth: 2, label: "Chapter 1", icon: NoteIcon, time: "3w", state: "published" },
	{ depth: 2, label: "Chapter 2", icon: NoteIcon, time: "6d", state: "published" },
	{ depth: 2, label: "Chapter 3", icon: NoteIcon, time: "2m", state: "changed", active: true },
	{ depth: 1, label: "Reading list", icon: BookIcon, disclosure: "closed", time: "2d" },
	{ depth: 0, label: "Home", icon: FolderIcon, tint: true, disclosure: "open" },
	{ depth: 1, label: "December budget", icon: WalletIcon, time: "3h" },
	{ depth: 1, label: "Ideas for the garden", icon: NoteIcon, time: "1d" },
	{ depth: 0, label: "Travel", icon: FolderIcon, tint: true, disclosure: "closed" },
	{ depth: 0, label: "Scratch", icon: FolderIcon, tint: true, disclosure: "closed" },
];

const outline = ["The caravan leaves", "Noon", "The well at Teru"];

const versions = [
	{ name: "Draft 4", when: "Now", current: true },
	{ name: "Draft 3", when: "Yesterday" },
	{ name: "Draft 2", when: "Mon" },
];

const progress = [
	{ label: "Drafted", done: true },
	{ label: "Revised", done: true },
	{ label: "Proofread", done: false },
	{ label: "Published", done: false },
];

function Chip({ children }: { children: ReactNode }) {
	return (
		<span className="flex h-7 items-center gap-1.5 rounded-full bg-fill px-2.5 text-label-secondary">
			{children}
		</span>
	);
}

function PanelSection({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="flex flex-col gap-2 border-t border-separator px-4 py-3.5 first:border-t-0">
			<Text as="h3" size="footnote" tone="secondary" weight="medium">
				{title}
			</Text>
			{children}
		</section>
	);
}

function Dot({ state }: { state: "published" | "changed" }) {
	return (
		<>
			<i
				className={`size-1.5 rounded-full ${state === "published" ? "bg-success" : "bg-accent"}`}
				aria-hidden
			/>
			<span className="sr-only">
				{state === "published" ? "Published" : "Changed since publishing"}
			</span>
		</>
	);
}

export default function NoteLarge() {
	return (
		<div className="flex bg-sidebar font-sans text-label" style={{ width: 1440, height: 900 }}>
			{/* Library */}
			<div className="flex w-72 shrink-0 flex-col px-3 pb-3">
				<div className="flex h-12 items-center gap-1">
					<Button variant="ghost" size="icon-sm" aria-label="Hide library">
						<SidebarIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" aria-label="Back">
						<ChevronLeftIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" aria-label="Forward" disabled>
						<ChevronRightIcon />
					</Button>
				</div>

				<Sidebar aria-label="Library" className="min-h-0 flex-1 gap-4">
					<SidebarGroup>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton
									icon={<EditIcon />}
									badge={
										<Text as="span" size="caption" tone="secondary">
											⌘N
										</Text>
									}
								>
									New note
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton icon={<FolderAddIcon />}>New folder</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton
									icon={<SearchIcon />}
									badge={
										<Text as="span" size="caption" tone="secondary">
											⌘K
										</Text>
									}
								>
									Search
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroup>

					<SidebarGroup className="min-h-0 flex-1">
						<Text as="h2" size="footnote" tone="secondary" weight="medium" className="ps-2">
							Notebook
						</Text>
						<SidebarMenu>
							{tree.map((row) => (
								<SidebarMenuItem key={`${row.depth}-${row.label}`}>
									<div style={{ paddingInlineStart: row.depth * 16 }}>
										<SidebarMenuButton
											size="sm"
											isActive={row.active}
											icon={
												<span className="flex items-center gap-1">
													<span className="grid size-3 place-items-center text-label-tertiary">
														{row.disclosure === "open" && <ChevronDownIcon className="size-3" />}
														{row.disclosure === "closed" && <ChevronRightIcon className="size-3" />}
													</span>
													<row.icon className={row.tint ? "size-4 fill-accent text-accent" : "size-4"} />
												</span>
											}
											badge={
												row.time && (
													<span className="flex items-center gap-1.5">
														{row.state && <Dot state={row.state} />}
														<Text as="span" size="caption" tone="secondary">
															{row.time}
														</Text>
													</span>
												)
											}
										>
											<span className="truncate">{row.label}</span>
										</SidebarMenuButton>
									</div>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroup>

					<SidebarGroup>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton
									size="sm"
									icon={<TrashIcon className="size-4" />}
									badge={
										<Text as="span" size="caption" tone="secondary">
											30 days
										</Text>
									}
								>
									Recently deleted
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroup>

					<div className="flex items-center justify-between border-t border-separator px-2 pt-3">
						<span className="flex items-center gap-1.5 text-label-tertiary">
							<LockIcon className="size-3.5" aria-hidden />
							<Text as="span" size="caption" tone="secondary">
								Private · encrypted
							</Text>
						</span>
						<Button variant="ghost" size="icon-sm" aria-label="Settings">
							<SettingsIcon />
						</Button>
					</div>
				</Sidebar>
			</div>

			{/* One inner card: header, page, inspector, dock */}
			<main className="my-3 me-3 flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-separator bg-paper">
				<header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-separator px-4">
					<div className="flex min-w-0 items-center gap-2">
						<Text as="h1" size="subheadline" weight="semibold" truncate>
							Chapter 3 · The Salt Road
						</Text>
						<Chip>
							<FolderIcon className="size-3.5 fill-accent text-accent" aria-hidden />
							<Text as="span" size="footnote" tone="secondary">
								Fiction
							</Text>
						</Chip>
						<Button variant="ghost" size="icon-sm" aria-label="More">
							<MoreIcon />
						</Button>
					</div>
					<div className="flex items-center gap-1">
						<Button variant="ghost" size="icon-sm" aria-label="Canvas">
							<PenIcon />
						</Button>
						<Button variant="secondary" size="icon-sm" aria-label="Inspector" aria-pressed>
							<SidebarIcon />
						</Button>
					</div>
				</header>

				<div className="flex min-h-0 flex-1">
					<article className="min-w-0 flex-1 overflow-hidden">
						<div className="mx-auto flex w-full max-w-136 flex-col gap-5 px-6 pt-10">
							<Text as="span" size="footnote" tone="secondary" weight="medium">
								Chapter 3
							</Text>
							<h2 className="font-serif text-large-title leading-large-title font-medium tracking-tight">
								The Salt Road
							</h2>
							<p className="font-serif text-title3 leading-8 text-ink">
								The caravan left before the heat, when the dunes were still the colour of ash and
								the camels walked as if they were asleep. Imara counted the water skins twice, then
								a third time, because counting was the only part of the journey she could control.
							</p>
							<h3 className="mt-2 font-serif text-title2 leading-title2 font-medium">Noon</h3>
							<p className="font-serif text-title3 leading-8 text-ink">
								By noon the road had become a rumour. Somewhere ahead was the well at Teru, and
								behind them, everything they had agreed not to talk about.
							</p>
						</div>
					</article>

					<aside
						aria-label="Inspector"
						className="w-72 shrink-0 overflow-hidden border-s border-separator bg-surface"
					>
						<PanelSection title="Versions">
							{versions.map((v) => (
								<div key={v.name} className="flex items-center justify-between">
									<span className="flex items-center gap-2">
										<HistoryIcon className="size-4 text-label-secondary" aria-hidden />
										<Text as="span" size="subheadline" weight={v.current ? "semibold" : "normal"}>
											{v.name}
										</Text>
									</span>
									<Text as="span" size="footnote" tone="secondary">
										{v.when}
									</Text>
								</div>
							))}
							<div className="flex items-center justify-between">
								<Text as="span" size="footnote" tone="secondary">
									Since Draft 3
								</Text>
								<span className="flex gap-2">
									<Text as="span" size="footnote" tone="success">
										+214
									</Text>
									<Text as="span" size="footnote" tone="danger">
										−12
									</Text>
								</span>
							</div>
						</PanelSection>
						<PanelSection title="Outline">
							{outline.map((o) => (
								<Text key={o} as="span" size="subheadline">
									{o}
								</Text>
							))}
						</PanelSection>
						<PanelSection title="Publishing">
							{progress.map((p) => (
								<span key={p.label} className="flex items-center gap-2">
									{p.done ? (
										<CheckmarkCircleIcon className="size-4 text-success" aria-hidden />
									) : (
										<i className="size-4 rounded-full border border-separator" aria-hidden />
									)}
									<Text as="span" size="subheadline" tone={p.done ? "secondary" : "default"}>
										{p.label}
									</Text>
								</span>
							))}
							<span className="flex items-center gap-1.5">
								<Dot state="published" />
								<Text as="span" size="footnote" tone="secondary">
									Published
								</Text>
								<i className="ms-2 size-1.5 rounded-full bg-accent" aria-hidden />
								<Text as="span" size="footnote" tone="secondary">
									Changed since
								</Text>
							</span>
						</PanelSection>
					</aside>
				</div>

				<footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-separator px-3">
					<div className="flex items-center gap-0.5">
						<Button variant="ghost" size="icon-sm" aria-label="Bold">
							<TextBoldIcon />
						</Button>
						<Button variant="ghost" size="icon-sm" aria-label="Italic">
							<TextItalicIcon />
						</Button>
						<Button variant="ghost" size="icon-sm" aria-label="List">
							<ChaptersIcon />
						</Button>
						<Button variant="ghost" size="icon-sm" aria-label="Checklist">
							<ChecklistIcon />
						</Button>
						<Button variant="ghost" size="icon-sm" aria-label="Attach">
							<AttachmentIcon />
						</Button>
					</div>
					<div className="flex items-center gap-4 pe-1">
						<Text as="span" size="caption" tone="secondary">
							214 words
						</Text>
						<Text as="span" size="caption" tone="secondary">
							Draft 4
						</Text>
						<span className="flex items-center gap-1.5 text-label-tertiary">
							<LockIcon className="size-3.5" aria-hidden />
							<Text as="span" size="caption" tone="secondary">
								Saved · encrypted
							</Text>
						</span>
					</div>
				</footer>
			</main>
		</div>
	);
}
