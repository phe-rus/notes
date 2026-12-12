import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	LexicalTypeaheadMenuPlugin,
	MenuOption,
} from "@lexical/react/LexicalTypeaheadMenuPlugin";
import { CalendarIcon } from "@passui/icons/calendar";
import { ClockIcon } from "@passui/icons/clock";
import { LinkIcon } from "@passui/icons/link";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { $createTextNode, $insertNodes } from "lexical";
import { motion } from "motion/react";
import {
	Fragment,
	type ReactNode,
	useContext,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import {
	findEmoji,
	loadTone,
	recentEmoji,
	rememberEmoji,
	saveTone,
	TONE_COLORS,
	takesTone,
	withTone,
} from "../../utils/emoji";
import { surfaceMotion } from "../../utils/motion";
import {
	NoteReferenceNode,
	NoteReferencesContext,
} from "./blocks/note-reference";
import { placeBesideCaret } from "./slash-plugin";

class Suggestion extends MenuOption {
	constructor(
		readonly label: string,
		readonly glyph: ReactNode,
		readonly group: string,
		readonly run: () => string | null,
		/** What goes into the note when this is a piece of text; a note is inserted by `run` instead. */
		readonly insert: string | null = null,
	) {
		super(label);
	}
}

/** The same card the "/" menu is: 240px, a soft rim, 32px rows, a small group label. */
function SuggestionMenu({
	options,
	selectedIndex,
	label,
	onPick,
	onHover,
	tones,
}: {
	tones?: { value: number; onPick: (tone: number) => void };
	options: Suggestion[];
	selectedIndex: number | null;
	label: string;
	onPick: (option: Suggestion) => void;
	onHover: (index: number) => void;
}) {
	const [place] = useState(placeBesideCaret);
	const from = "bottom" in place ? "above" : "below";
	const list = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const scroller = list.current;
		const row = scroller?.querySelector<HTMLElement>('[aria-selected="true"]');
		if (!scroller || !row) return;
		const top = row.offsetTop;
		const bottom = top + row.offsetHeight;
		if (top < scroller.scrollTop) scroller.scrollTop = top;
		else if (bottom > scroller.scrollTop + scroller.clientHeight) {
			scroller.scrollTop = bottom - scroller.clientHeight;
		}
	}, [selectedIndex, options]);

	return (
		<motion.div
			{...surfaceMotion(from)}
			exit={undefined}
			style={{
				...place,
				boxShadow:
					"0 16px 48px 0 rgb(17 24 39 / 0.06), 0 12px 24px 0 rgb(17 24 39 / 0.05), 0 6px 8px 0 rgb(17 24 39 / 0.03), 0 2px 3px 0 rgb(17 24 39 / 0.03)",
			}}
			className="fixed z-50 w-60 max-w-[calc(100vw-1rem)] overflow-hidden rounded-[18px] border border-separator/70 bg-elevated"
		>
			<div
				ref={list}
				role="listbox"
				aria-label={label}
				style={{ maxHeight: place.maxHeight }}
				className="relative overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			>
				{options.map((option, index) => {
					const first = options[index - 1]?.group !== option.group;

					return (
						<Fragment key={option.key}>
							{first && index > 0 && (
								<div aria-hidden className="mx-2 my-2 h-px bg-separator/80" />
							)}
							{first && option.group && (
								<div
									className={cn(
										"px-2 pb-1 text-xs leading-4 font-semibold text-label",
										index === 0 ? "pt-1.5" : "pt-1",
									)}
								>
									{option.group}
								</div>
							)}
							<Button
								ref={(element: HTMLButtonElement | null) =>
									option.setRefElement(element)
								}
								id={`suggestion-item-${index}`}
								tabIndex={-1}
								role="option"
								aria-selected={index === selectedIndex}
								variant="ghost"
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => onPick(option)}
								onPointerMove={() => onHover(index)}
								className={cn(
									"h-8 w-full justify-start gap-2 rounded-xl px-2 text-start text-[0.875rem]! leading-5 font-normal! text-label-secondary active:scale-100",
									index === selectedIndex && "bg-fill text-label",
								)}
							>
								<span
									aria-hidden
									className="grid size-5 shrink-0 place-items-center text-base [&_svg]:size-4"
								>
									{option.glyph}
								</span>
								<span className="truncate">{option.label}</span>
							</Button>
						</Fragment>
					);
				})}
			</div>
			{tones && (
				<div
					role="radiogroup"
					aria-label="Skin tone"
					className="flex items-center justify-between border-t border-separator/70 px-3.5 py-2"
				>
					{TONE_COLORS.map((color, tone) => (
						<button
							key={color}
							type="button"
							role="radio"
							aria-checked={tone === tones.value}
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => tones.onPick(tone)}
							style={{ backgroundColor: color }}
							className={cn(
								"size-4 rounded-full outline-offset-2 transition-transform active:scale-90",
								tone === tones.value && "outline-2 outline-label-tertiary",
							)}
						/>
					))}
				</div>
			)}
		</motion.div>
	);
}

/** ":" and a word, after a space or at the start of a line: ":smi" offers smiling faces. */
function emojiTrigger(text: string) {
	const found = /(^|\s|\()(:([a-z0-9_+-]{0,20}))$/i.exec(text);
	if (!found) return null;

	return {
		leadOffset: found.index + (found[1]?.length ?? 0),
		matchingString: found[3] ?? "",
		replaceableString: found[2] ?? "",
	};
}

/** Type ":" and the name of a thing, and an emoji is one pick away. */
export function EmojiPlugin() {
	const [editor] = useLexicalComposerContext();
	const [query, setQuery] = useState("");
	const [tone, setTone] = useState(loadTone);
	const [recent, setRecent] = useState(recentEmoji);
	const options = useMemo(() => {
		const plain = query.trim() === "";
		const known = recent.map((emoji) => emoji.glyph);
		const found = plain
			? recent
			: findEmoji(query).sort(
					(a, b) =>
						Number(known.includes(b.glyph)) - Number(known.includes(a.glyph)),
				);

		return found.map((emoji) => {
			const glyph = withTone(emoji.glyph, tone);

			return new Suggestion(
				emoji.name,
				glyph,
				plain ? "Recent" : "",
				() => glyph,
				glyph,
			);
		});
	}, [query, tone, recent]);
	const toneable = useMemo(
		() =>
			(query.trim() === "" ? recent : findEmoji(query)).some((emoji) =>
				takesTone(emoji.glyph),
			),
		[query, recent],
	);

	return (
		<LexicalTypeaheadMenuPlugin<Suggestion>
			triggerFn={emojiTrigger}
			onQueryChange={(text) => setQuery(text ?? "")}
			options={options}
			onSelectOption={(option, nodeToRemove, closeMenu) => {
				editor.update(() => {
					nodeToRemove?.remove();
					$insertNodes([$createTextNode(option.insert ?? "")]);
				});
				const plain = (option.insert ?? "").replace(
					/[\u{1F3FB}-\u{1F3FF}]/u,
					"",
				);
				const base = recentEmoji()
					.concat(findEmoji(option.label, 40))
					.find((emoji) => emoji.name === option.label);
				rememberEmoji(base?.glyph ?? plain);
				setRecent(recentEmoji());
				closeMenu();
			}}
			menuRenderFn={(
				anchor,
				{ selectedIndex, selectOptionAndCleanUp, setHighlightedIndex },
			) =>
				anchor.current && options.length > 0
					? createPortal(
							<SuggestionMenu
								options={options}
								selectedIndex={selectedIndex}
								label="Emoji"
								tones={
									toneable
										? {
												value: tone,
												onPick: (next) => {
													setTone(next);
													saveTone(next);
												},
											}
										: undefined
								}
								onPick={selectOptionAndCleanUp}
								onHover={setHighlightedIndex}
							/>,
							document.body,
						)
					: null
			}
		/>
	);
}

const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

/** "9 Dec 2026": plain text, so the Calendar reads it like any date typed by hand. */
function dateWords(daysAway: number) {
	const day = new Date();
	day.setDate(day.getDate() + daysAway);

	return `${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear()}`;
}

/** "@" after a space or at the start of a line, with whatever has been typed since. */
function mentionTrigger(text: string) {
	const found = /(^|\s|\()(@([^@\n]{0,30}))$/.exec(text);
	if (!found) return null;
	const query = found[3] ?? "";
	if (query.startsWith(" ")) return null;

	return {
		leadOffset: found.index + (found[1]?.length ?? 0),
		matchingString: query,
		replaceableString: found[2] ?? "",
	};
}

const DATES = [
	{ label: "Today", days: 0, words: "today now" },
	{ label: "Tomorrow", days: 1, words: "tomorrow" },
	{ label: "Next week", days: 7, words: "next week" },
];

/** Type "@" to point at a note or drop in a date. */
export function MentionPlugin() {
	const [editor] = useLexicalComposerContext();
	const { notes, currentId } = useContext(NoteReferencesContext);
	const [query, setQuery] = useState("");
	const options = useMemo(() => {
		const needle = query.trim().toLowerCase();
		// A typed word means the start of a word in the name ("tom" is not "Customers").
		const starts = (name: string) =>
			name
				.toLowerCase()
				.split(/\s+/)
				.some((word) => word.startsWith(needle));
		const others = notes.filter((note) => note.id !== currentId);
		const named = needle ? others.filter((note) => starts(note.name)) : others;
		const found = (
			named.length || !needle
				? named
				: others.filter((note) => note.name.toLowerCase().includes(needle))
		)
			.slice(0, 8)
			.map(
				(note) =>
					new Suggestion(
						note.name || "Untitled",
						<LinkIcon />,
						"Notes",
						() => note.id,
					),
			);
		const dates = DATES.filter((date) =>
			`${date.label} ${date.words}`.toLowerCase().includes(needle),
		).map(
			(date) =>
				new Suggestion(
					`${date.label} · ${dateWords(date.days)}`,
					date.days === 0 ? <ClockIcon /> : <CalendarIcon />,
					"Dates",
					() => null,
					dateWords(date.days),
				),
		);

		// Asking for a date by name ("@tom") puts the date first.
		return needle && dates.length ? [...dates, ...found] : [...found, ...dates];
	}, [query, notes, currentId]);

	return (
		<LexicalTypeaheadMenuPlugin<Suggestion>
			triggerFn={mentionTrigger}
			onQueryChange={(text) => setQuery(text ?? "")}
			options={options}
			onSelectOption={(option, nodeToRemove, closeMenu) => {
				editor.update(() => {
					nodeToRemove?.remove();
					const id = option.run();
					if (id) $insertNodes([new NoteReferenceNode(id, "link")]);
					else $insertNodes([$createTextNode(option.insert ?? "")]);
				});
				closeMenu();
			}}
			menuRenderFn={(
				anchor,
				{ selectedIndex, selectOptionAndCleanUp, setHighlightedIndex },
			) =>
				anchor.current && options.length > 0
					? createPortal(
							<SuggestionMenu
								options={options}
								selectedIndex={selectedIndex}
								label="Mention a note or a date"
								onPick={selectOptionAndCleanUp}
								onHover={setHighlightedIndex}
							/>,
							document.body,
						)
					: null
			}
		/>
	);
}
