import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Extension } from "@tiptap/react";

const TAG = /(^|\s)(#[\p{L}\p{N}_-]+)/gu;

/** Shows each #tag in the accent colour. Display only: the text stays text. */
export const TagHighlight = Extension.create({
	name: "tagHighlight",
	addProseMirrorPlugins() {
		return [
			new Plugin({
				props: {
					decorations(state) {
						const marks: Decoration[] = [];
						state.doc.descendants((node, pos) => {
							if (!node.isText || !node.text) return;
							for (const match of node.text.matchAll(TAG)) {
								const from = pos + (match.index ?? 0) + match[1].length;
								marks.push(
									Decoration.inline(from, from + match[2].length, {
										class: "note-tag",
									}),
								);
							}
						});

						return DecorationSet.create(state.doc, marks);
					},
				},
			}),
		];
	},
});
