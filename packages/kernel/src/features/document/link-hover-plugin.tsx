import { $isLinkNode, LinkNode } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { CopyIcon } from "@passui/icons/copy";
import { ExternalLinkIcon } from "@passui/icons/external-link";
import { UnlinkIcon } from "@passui/icons/unlink";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	$getNearestNodeFromDOMNode,
	$getNodeByKey,
	$setSelection,
} from "lexical";
import { AnimatePresence } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FloatingSurface } from "../../components/floating-surface";
import { IconButton } from "../../components/icon-button";
import { sanitizeUrl } from "./safe-url";

type Hover = { key: string; url: string; left: number; top: number };

const SHOW_AFTER = 350;
const HIDE_AFTER = 250;

/**
 * Rest the pointer on a link and a small card appears under it: the address
 * (click it to change it), open, copy, remove. It stays while the pointer is
 * on the link or on the card, and goes a moment after it leaves both.
 */
export function LinkHoverPlugin() {
	const [editor] = useLexicalComposerContext();
	const [hover, setHover] = useState<Hover | null>(null);
	const [editing, setEditing] = useState(false);
	const [bad, setBad] = useState(false);
	const showTimer = useRef<number>(0);
	const hideTimer = useRef<number>(0);
	const overCard = useRef(false);

	const cancelHide = () => window.clearTimeout(hideTimer.current);
	const scheduleHide = () => {
		window.clearTimeout(showTimer.current);
		window.clearTimeout(hideTimer.current);
		hideTimer.current = window.setTimeout(() => {
			if (overCard.current) return;
			setHover(null);
			setEditing(false);
			setBad(false);
		}, HIDE_AFTER);
	};

	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;

		const anchorOf = (target: EventTarget | null) =>
			target instanceof Element
				? (target.closest("a[href]") as HTMLAnchorElement | null)
				: null;

		const onOver = (event: MouseEvent) => {
			const anchor = anchorOf(event.target);
			if (!anchor || !root.contains(anchor)) return;
			cancelHide();
			window.clearTimeout(showTimer.current);
			showTimer.current = window.setTimeout(() => {
				let key = "";
				let url = "";
				editor.read(() => {
					const node = $getNearestNodeFromDOMNode(anchor);
					const link = node
						? $isLinkNode(node)
							? node
							: node.getParents().find($isLinkNode)
						: null;
					if (link) {
						key = link.getKey();
						url = link.getURL();
					}
				});
				if (!key) return;
				const box = anchor.getBoundingClientRect();
				setEditing(false);
				setBad(false);
				setHover({ key, url, left: box.left + box.width / 2, top: box.bottom });
			}, SHOW_AFTER);
		};
		const onOut = (event: MouseEvent) => {
			if (anchorOf(event.target)) scheduleHide();
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setHover(null);
			setEditing(false);
		};

		root.addEventListener("mouseover", onOver);
		root.addEventListener("mouseout", onOut);
		root.addEventListener("keydown", onKey);
		// Typing or scrolling moves the link out from under the card.
		const away = () => {
			window.clearTimeout(showTimer.current);
			setHover(null);
			setEditing(false);
		};
		root.addEventListener("input", away);
		window.addEventListener("scroll", away, true);
		return () => {
			root.removeEventListener("mouseover", onOver);
			root.removeEventListener("mouseout", onOut);
			root.removeEventListener("keydown", onKey);
			root.removeEventListener("input", away);
			window.removeEventListener("scroll", away, true);
			window.clearTimeout(showTimer.current);
			window.clearTimeout(hideTimer.current);
		};
	}, [editor]);

	const change = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!hover) return;
		const value = String(new FormData(event.currentTarget).get("href") ?? "");
		const href = sanitizeUrl(value);
		if (!href) {
			setBad(true);
			return;
		}
		editor.update(() => {
			const node = $getNodeByKey(hover.key);
			if (node instanceof LinkNode) node.setURL(href);
		});
		setHover({ ...hover, url: href });
		setEditing(false);
		setBad(false);
	};

	const remove = () => {
		if (!hover) return;
		editor.update(() => {
			const node = $getNodeByKey(hover.key);
			if (node instanceof LinkNode) {
				for (const child of node.getChildren()) node.insertBefore(child);
				node.remove();
			}
			$setSelection(null);
		});
		setHover(null);
	};

	return createPortal(
		<AnimatePresence>
			{hover && (
				<div
					key="link-hover"
					className="fixed z-50"
					style={{
						left: Math.min(
							Math.max(hover.left, 150),
							window.innerWidth - 150,
						),
						top: hover.top + 6,
						translate: "-50% 0",
					}}
					onMouseEnter={() => {
						overCard.current = true;
						cancelHide();
					}}
					onMouseLeave={() => {
						overCard.current = false;
						scheduleHide();
					}}
				>
					<FloatingSurface
						from="above"
						className="flex max-w-[20rem] items-center gap-0.5 rounded-xl p-1"
					>
						{editing ? (
							<form onSubmit={change} className="flex items-center gap-1 pl-1">
								<input
									name="href"
									defaultValue={hover.url}
									aria-label="Link address"
									aria-invalid={bad || undefined}
									// biome-ignore lint/a11y/noAutofocus: it opens because the person chose to change the address
									autoFocus
									onKeyDown={(event) => {
										if (event.key === "Escape") {
											event.stopPropagation();
											setEditing(false);
										}
									}}
									className={cn(
										"h-7 w-56 bg-transparent px-1 text-footnote text-label outline-none",
										bad && "text-danger",
									)}
								/>
								<Button type="submit" size="xs" variant="secondary">
									Set
								</Button>
							</form>
						) : (
							<>
								<button
									type="button"
									title="Change the address"
									onClick={() => setEditing(true)}
									className="h-7 min-w-0 max-w-52 truncate rounded-lg px-2 text-footnote text-label-secondary hover:bg-fill/30"
								>
									{hover.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
								</button>
								<IconButton
									tier="tool"
									label="Open link"
									onClick={() =>
										window.open(hover.url, "_blank", "noopener,noreferrer")
									}
								>
									<ExternalLinkIcon />
								</IconButton>
								<IconButton
									tier="tool"
									label="Copy link"
									onClick={() => void navigator.clipboard.writeText(hover.url)}
								>
									<CopyIcon />
								</IconButton>
								<IconButton tier="tool" label="Remove link" onClick={remove}>
									<UnlinkIcon />
								</IconButton>
							</>
						)}
					</FloatingSurface>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
