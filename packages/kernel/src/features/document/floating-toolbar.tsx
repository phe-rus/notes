import { $toggleLink } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $patchStyleText } from "@lexical/selection";
import { BubbleIcon } from "@passui/icons/bubble";
import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { CodeIcon } from "@passui/icons/code";
import { HighlighterIcon } from "@passui/icons/highlighter";
import { LinkIcon } from "@passui/icons/link";
import { PaletteIcon } from "@passui/icons/palette";
import { TextBoldIcon } from "@passui/icons/text-bold";
import { TextItalicIcon } from "@passui/icons/text-italic";
import { TextStrikethroughIcon } from "@passui/icons/text-strikethrough";
import { TextUnderlineIcon } from "@passui/icons/text-underline";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@passui/react/popover";
import {
	$getSelection,
	$isRangeSelection,
	$setSelection,
	type BaseSelection,
	FORMAT_TEXT_COMMAND,
	type TextFormatType,
} from "lexical";
import { AnimatePresence } from "motion/react";
import {
	type FormEvent,
	type ReactNode,
	useContext,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { FloatingSurface } from "../../components/floating-surface";
import { IconButton } from "../../components/icon-button";
import { sanitizeUrl, setBlockType } from "./document";
import { TURN_INTO } from "./drag-handle";
import { $commentSelection, CommentsContext } from "./margin-comments";
import { useSelectionState } from "./selection";
import {
	backgroundColorValue,
	COLOR_LABELS,
	NOTE_COLORS,
	type NoteColor,
	textColorValue,
} from "./text-colors";

const MARKS: Array<{
	format: TextFormatType;
	label: string;
	icon: ReactNode;
}> = [
	{ format: "bold", label: "Bold", icon: <TextBoldIcon /> },
	{ format: "italic", label: "Italic", icon: <TextItalicIcon /> },
	{ format: "underline", label: "Underline", icon: <TextUnderlineIcon /> },
	{
		format: "strikethrough",
		label: "Strikethrough",
		icon: <TextStrikethroughIcon />,
	},
	{ format: "code", label: "Code", icon: <CodeIcon /> },
];

/** Where the selected words are on screen, or null when no words are selected in the page. */
function selectedBox(root: HTMLElement | null, text: string): DOMRect | null {
	const selection = window.getSelection();
	if (!(root && selection) || selection.isCollapsed || !text.trim())
		return null;
	if (!root.contains(selection.anchorNode)) return null;
	const rect = selection.getRangeAt(0).getBoundingClientRect();

	return rect.width > 0 ? rect : null;
}

/** "Text", "Heading 2", … for the block the selection is in. */
const blockLabel = (block: string) =>
	TURN_INTO.find(([, type]) => type === block)?.[0] ?? "Text";

/**
 * The bar that floats over selected words: the block type to turn into, the
 * marks, a link, a colour, a highlight. It waits for the pointer to let go, so
 * it never chases a selection that is still being dragged, and it stays put
 * while one of its own panels (the link field, the colours) holds the focus.
 */
export function FloatingToolbar() {
	const [editor] = useLexicalComposerContext();
	const on = useSelectionState();
	const [box, setBox] = useState<DOMRect | null>(null);
	const surface = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const element = surface.current;
		const pane = editor.getRootElement()?.closest("article");
		if (!box || !element || !pane) return;
		const place = () => {
			const bounds = pane.getBoundingClientRect();
			const viewport = window.visualViewport;
			const left = Math.max(bounds.left, viewport?.offsetLeft ?? 0) + 8;
			const right =
				Math.min(
					bounds.right,
					(viewport?.offsetLeft ?? 0) + (viewport?.width ?? innerWidth),
				) - 8;
			const top = Math.max(bounds.top + 48, viewport?.offsetTop ?? 0) + 8;
			const bottom =
				Math.min(
					bounds.bottom,
					(viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight),
				) - 8;
			element.style.maxWidth = `${Math.max(0, right - left)}px`;
			element.style.maxHeight = `${Math.max(0, bottom - top)}px`;
			const width = element.offsetWidth;
			const height = element.offsetHeight;
			const above = box.top - height - 8;
			element.style.left = `${Math.max(left, Math.min(box.left + box.width / 2 - width / 2, right - width))}px`;
			element.style.top = `${Math.max(top, Math.min(above >= top ? above : box.bottom + 8, bottom - height))}px`;
			element.style.visibility = "visible";
		};
		place();
		const observer = new ResizeObserver(place);
		observer.observe(element);
		observer.observe(pane);
		return () => observer.disconnect();
	}, [box, editor]);
	const [linking, setLinking] = useState(false);
	const [colouring, setColouring] = useState(false);
	const [turning, setTurning] = useState(false);
	const [linkError, setLinkError] = useState(false);
	const [commenting, setCommenting] = useState(false);
	const { add: addComment } = useContext(CommentsContext);
	const saved = useRef<BaseSelection | null>(null);
	const holding = useRef(false);
	holding.current = linking || colouring || turning || commenting;

	/** Opens a panel that takes the focus, remembering which words were selected. */
	const remember = () => {
		saved.current =
			editor.getEditorState().read(() => $getSelection()?.clone()) ?? null;
	};

	/** Runs an edit on the words that were selected before a panel took the focus. */
	const onSelected = (run: () => void) => {
		editor.update(
			() => {
				if (saved.current) $setSelection(saved.current.clone());
				run();
			},
			{ discrete: true },
		);
	};

	const close = () => {
		setLinking(false);
		setCommenting(false);
		setColouring(false);
		setLinkError(false);
	};

	useEffect(() => {
		let frame = 0;
		let held = false;
		const place = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				if (holding.current) return;
				const text = editor.getEditorState().read(() => {
					const selection = $getSelection();

					return $isRangeSelection(selection) ? selection.getTextContent() : "";
				});
				setBox(held ? null : selectedBox(editor.getRootElement(), text));
			});
		};
		const down = (event: MouseEvent) => {
			const target = event.target as Element;
			if (editor.getRootElement()?.contains(target)) {
				held = true;
				setBox(null);
				holding.current = false;
				close();
			}
		};
		const up = () => {
			held = false;
			place();
		};
		document.addEventListener("selectionchange", place);
		document.addEventListener("mousedown", down);
		document.addEventListener("mouseup", up);
		window.addEventListener("scroll", place, true);
		window.addEventListener("resize", place);
		window.visualViewport?.addEventListener("resize", place);
		window.visualViewport?.addEventListener("scroll", place);
		const stop = editor.registerUpdateListener(place);

		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener("selectionchange", place);
			document.removeEventListener("mousedown", down);
			document.removeEventListener("mouseup", up);
			window.removeEventListener("scroll", place, true);
			window.removeEventListener("resize", place);
			window.visualViewport?.removeEventListener("resize", place);
			window.visualViewport?.removeEventListener("scroll", place);
			stop();
		};
	}, [editor]);

	const setLink = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const value = new FormData(event.currentTarget).get("href");
		const text = typeof value === "string" ? value.trim() : "";
		if (!text) {
			// An empty field takes the link off.
			onSelected(() => $toggleLink(null));
			close();
			editor.focus();
			return;
		}
		const href = sanitizeUrl(
			/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`,
		);
		if (!href) {
			setLinkError(true);
			return;
		}
		onSelected(() => $toggleLink(href));
		close();
		editor.focus();
	};

	const setComment = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const value = new FormData(event.currentTarget).get("comment");
		const text = typeof value === "string" ? value.trim() : "";
		if (!text) return;
		onSelected(() => {
			const commentId = $commentSelection();
			if (commentId) addComment(commentId, text);
		});
		close();
		editor.focus();
	};

	const paint = (
		property: "color" | "background-color",
		value: string | null,
	) => {
		onSelected(() => {
			const selection = $getSelection();
			if ($isRangeSelection(selection))
				$patchStyleText(selection, { [property]: value });
		});
		setColouring(false);
		editor.focus();
	};

	return createPortal(
		<AnimatePresence>
			{box && (
				<div
					ref={surface}
					key="floating"
					data-floating-toolbar
					className="fixed z-50 w-max rounded-2xl"
					style={{
						visibility: "hidden",
					}}
				>
					<FloatingSurface
						from="below"
						className="flex max-h-[inherit] max-w-full min-w-0 items-center gap-0.5 overflow-auto rounded-2xl p-1 [scrollbar-width:none]"
					>
						{commenting ? (
							<form
								onSubmit={setComment}
								className="flex items-center gap-1 pl-1"
							>
								<BubbleIcon className="size-4 text-label-secondary" />
								<input
									name="comment"
									placeholder="Add a comment"
									aria-label="Comment"
									// biome-ignore lint/a11y/noAutofocus: it opens because the person asked to comment
									autoFocus
									onKeyDown={(event) => {
										if (event.key === "Escape") {
											event.stopPropagation();
											close();
											editor.focus();
										}
									}}
									className="h-7 w-56 bg-transparent px-1 text-footnote text-label outline-none placeholder:text-label-tertiary"
								/>
								<Button type="submit" size="xs" variant="secondary">
									Comment
								</Button>
							</form>
						) : linking ? (
							<form onSubmit={setLink} className="flex items-center gap-1 pl-1">
								<LinkIcon className="size-4 text-label-secondary" />
								<input
									name="href"
									defaultValue={on.link ?? ""}
									placeholder="Paste or type a link"
									aria-label="Link address"
									aria-invalid={linkError || undefined}
									// biome-ignore lint/a11y/noAutofocus: it opens because the person asked for a link
									autoFocus
									onKeyDown={(event) => {
										if (event.key === "Escape") {
											event.stopPropagation();
											close();
											editor.focus();
										}
									}}
									className={cn(
										"h-7 w-56 bg-transparent px-1 text-footnote text-label outline-none placeholder:text-label-tertiary",
										linkError && "text-danger",
									)}
								/>
								<Button type="submit" size="xs" variant="secondary">
									Set
								</Button>
							</form>
						) : (
							<>
								<DropdownMenu
									placement="bottom-start"
									onOpenChange={({ open }) => {
										if (open) remember();
										setTurning(open);
									}}
								>
									<DropdownMenuTrigger
										render={
											<Button
												variant="ghost"
												size="xs"
												className="gap-1 px-2 font-medium"
												onMouseDown={(event) => event.preventDefault()}
											/>
										}
									>
										{blockLabel(on.block)}
										<ChevronDownIcon className="size-3.5 opacity-60" />
									</DropdownMenuTrigger>
									<DropdownMenuContent>
										{TURN_INTO.map(([label, type]) => (
											<DropdownMenuItem
												key={type}
												value={type}
												onSelect={() => {
													onSelected(() =>
														setBlockType(editor, type, on.block),
													);
													setTurning(false);
												}}
											>
												{label}
											</DropdownMenuItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
								<span aria-hidden className="mx-0.5 h-5 w-px bg-separator/70" />
								{MARKS.map(({ format, label, icon }) => (
									<IconButton
										key={format}
										label={label}
										aria-pressed={on[format as keyof typeof on] === true}
										onMouseDown={(event) => event.preventDefault()}
										onClick={() =>
											editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
										}
										className={cn(
											on[format as keyof typeof on] === true &&
												"text-accent-text!",
										)}
									>
										{icon}
									</IconButton>
								))}
								<span aria-hidden className="mx-0.5 h-5 w-px bg-separator/70" />
								<IconButton
									label="Link"
									aria-pressed={on.link !== null}
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => {
										remember();
										setLinking(true);
									}}
									className={cn(on.link !== null && "text-accent-text!")}
								>
									<LinkIcon />
								</IconButton>
								<IconButton
									label="Comment"
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => {
										remember();
										setCommenting(true);
									}}
								>
									<BubbleIcon />
								</IconButton>
								<IconButton
									label="Highlight"
									aria-pressed={on.highlight}
									onMouseDown={(event) => event.preventDefault()}
									onClick={() =>
										editor.dispatchCommand(FORMAT_TEXT_COMMAND, "highlight")
									}
									className={cn(on.highlight && "text-accent-text!")}
								>
									<HighlighterIcon />
								</IconButton>
								<Popover
									placement="bottom"
									offset={10}
									open={colouring}
									onOpenChange={({ open }) => {
										if (open) remember();
										setColouring(open);
									}}
								>
									<PopoverTrigger
										render={
											<IconButton
												label="Colour"
												onMouseDown={(event) => event.preventDefault()}
											/>
										}
									>
										<PaletteIcon />
									</PopoverTrigger>
									<PopoverContent data-editor-panel className="w-60 p-2.5">
										<ColourGrid
											onText={(value) => paint("color", value)}
											onBackground={(value) => paint("background-color", value)}
										/>
									</PopoverContent>
								</Popover>
							</>
						)}
					</FloatingSurface>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

/** Text colours as letters, background colours as chips, each with "default" first to clear it. */
function ColourGrid({
	onText,
	onBackground,
}: {
	onText: (value: string | null) => void;
	onBackground: (value: string | null) => void;
}) {
	const cell =
		"grid size-8 place-items-center rounded-lg border border-separator/60 text-sm font-semibold outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-accent";

	return (
		<div className="grid gap-3">
			<div className="grid gap-1.5">
				<span className="px-0.5 text-xs font-semibold text-label">Text</span>
				<div className="flex flex-wrap gap-1.5">
					<button
						type="button"
						aria-label="Default text colour"
						title="Default"
						className={cell}
						onClick={() => onText(null)}
					>
						A
					</button>
					{NOTE_COLORS.map((color: NoteColor) => (
						<button
							key={color}
							type="button"
							aria-label={`${COLOR_LABELS[color]} text`}
							title={COLOR_LABELS[color]}
							className={cell}
							style={{ color: textColorValue(color) }}
							onClick={() => onText(textColorValue(color))}
						>
							A
						</button>
					))}
				</div>
			</div>
			<div className="grid gap-1.5">
				<span className="px-0.5 text-xs font-semibold text-label">
					Background
				</span>
				<div className="flex flex-wrap gap-1.5">
					<button
						type="button"
						aria-label="No background"
						title="None"
						className={cell}
						onClick={() => onBackground(null)}
					>
						∅
					</button>
					{NOTE_COLORS.map((color: NoteColor) => (
						<button
							key={color}
							type="button"
							aria-label={`${COLOR_LABELS[color]} background`}
							title={COLOR_LABELS[color]}
							className={cell}
							style={{ background: backgroundColorValue(color) }}
							onClick={() => onBackground(backgroundColorValue(color))}
						/>
					))}
				</div>
			</div>
		</div>
	);
}
