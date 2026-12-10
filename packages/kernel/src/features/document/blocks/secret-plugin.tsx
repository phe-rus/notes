import { $isCodeNode } from "@lexical/code";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$createTextNode,
	$getRoot,
	$getSelection,
	$isRangeSelection,
	$isTextNode,
	COMMAND_PRIORITY_EDITOR,
	createCommand,
	type LexicalCommand,
	type LexicalNode,
	TextNode,
} from "lexical";
import { useEffect } from "react";
import { $createSecretNode, $isSecretNode, SecretNode } from "./secret-node";

/** Hide the selected text as a secret, or show it again when it already is one. */
export const TOGGLE_SECRET_COMMAND: LexicalCommand<void> = createCommand(
	"TOGGLE_SECRET_COMMAND",
);
/** Find passwords, PINs and codes written in this note and hide them. */
export const HIDE_SECRETS_COMMAND: LexicalCommand<void> = createCommand(
	"HIDE_SECRETS_COMMAND",
);

/**
 * What names a secret. A line like "Wi-Fi password: Teru-5G" or "PIN = 4821" hides what follows
 * the colon, equals sign or dash. Plain "key" or "pin" inside another word never matches.
 */
const LABEL =
	"pass(?:word|code|phrase| code)?|pin(?: code)?|puk|otp|cvv|cvc|security code|secret(?: key)?|token|api key|access key|private key|wi-?fi (?:key|code)|recovery (?:code|words?)";
const SECRET_LINE = new RegExp(
	`\\b(?:${LABEL})\\b[^:=\\n]{0,24}?(?:\\s*[:=]\\s*|\\s[-–—]\\s)(?=\\S)`,
	"i",
);

/** Where the hidden part of a line starts, or -1 when the line names no secret. */
export function secretStart(line: string) {
	const found = SECRET_LINE.exec(line);

	return found ? found.index + found[0].length : -1;
}

/** Turns what follows a secret's name into a SecretNode, in place. */
function hideAfterLabel(node: TextNode) {
	const start = secretStart(node.getTextContent());
	if (start < 0 || start >= node.getTextContent().length) return false;
	const selection = $getSelection();
	const caret =
		$isRangeSelection(selection) &&
		selection.isCollapsed() &&
		selection.anchor.key === node.getKey()
			? selection.anchor.offset
			: null;
	const [, value] = start === 0 ? [null, node] : node.splitText(start);
	const secret = $createSecretNode(value.getTextContent());
	secret.setFormat(value.getFormat());
	value.replace(secret);
	if (caret !== null) {
		const at = Math.max(0, caret - start);
		secret.select(at, at);
	}

	return true;
}

function* textNodes(node: LexicalNode): Generator<TextNode> {
	if ($isTextNode(node)) {
		yield node;

		return;
	}
	if ("getChildren" in node && typeof node.getChildren === "function")
		for (const child of node.getChildren() as LexicalNode[])
			yield* textNodes(child);
}

/**
 * Secrets in a note: hidden as dots until clicked, found by what they are called ("password",
 * "PIN", "passcode"...) or hidden by hand. `confirmReveal` lets the app ask for its passcode first.
 */
export function SecretPlugin({
	confirmReveal,
}: {
	confirmReveal?: () => Promise<boolean>;
}) {
	const [editor] = useLexicalComposerContext();

	useEffect(() => {
		// Typing or pasting "password: value" hides the value.
		const unTransform = editor.registerNodeTransform(TextNode, (node) => {
			if (node.getType() !== "text" || !node.isSimpleText()) return;
			const parent = node.getParent();
			if (!parent || $isCodeNode(parent) || $isCodeNode(parent.getParent()))
				return;
			hideAfterLabel(node);
		});
		const unToggle = editor.registerCommand(
			TOGGLE_SECRET_COMMAND,
			() => {
				const selection = $getSelection();
				if (!$isRangeSelection(selection)) return false;
				const nodes = selection.getNodes().filter($isTextNode);
				if (nodes.length === 0) return false;
				if (selection.isCollapsed() || nodes.length === 0) {
					// No selection: start a hidden value at the caret.
					const secret = $createSecretNode("");
					selection.insertNodes([secret]);
					secret.select(0, 0);

					return true;
				}
				const everySecret = nodes.every($isSecretNode);
				const parts = selection.extract().filter($isTextNode);
				for (const part of parts) {
					part.replace(
						everySecret
							? $createTextNode(part.getTextContent())
							: $createSecretNode(part.getTextContent()),
					);
				}

				return true;
			},
			COMMAND_PRIORITY_EDITOR,
		);
		const unHide = editor.registerCommand(
			HIDE_SECRETS_COMMAND,
			() => {
				for (const block of $getRoot().getChildren())
					for (const node of textNodes(block))
						if (node.getType() === "text") hideAfterLabel(node);

				return true;
			},
			COMMAND_PRIORITY_EDITOR,
		);

		return () => {
			unTransform();
			unToggle();
			unHide();
		};
	}, [editor]);

	// A click shows a secret for a short while; it hides again by itself.
	useEffect(() => {
		const timers = new Map<HTMLElement, number>();
		const hide = (element: HTMLElement) => {
			delete element.dataset.revealed;
			const timer = timers.get(element);
			if (timer) window.clearTimeout(timer);
			timers.delete(element);
		};
		const hideAll = () => {
			for (const element of [...timers.keys()]) hide(element);
		};
		const onClick = async (event: MouseEvent) => {
			const element = (
				event.target as HTMLElement | null
			)?.closest<HTMLElement>("[data-secret]");
			if (!element) return;
			if (element.dataset.revealed !== undefined) {
				hide(element);

				return;
			}
			if (confirmReveal && !(await confirmReveal())) return;
			element.dataset.revealed = "";
			timers.set(
				element,
				window.setTimeout(() => hide(element), 15_000),
			);
		};
		const root = editor.getRootElement();
		root?.addEventListener("click", onClick);
		root?.addEventListener("blur", hideAll);

		return () => {
			root?.removeEventListener("click", onClick);
			root?.removeEventListener("blur", hideAll);
			hideAll();
		};
	}, [editor, confirmReveal]);

	return null;
}

export { SecretNode };
