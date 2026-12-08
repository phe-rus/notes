import {
	$createParagraphNode,
	$getNodeByKey,
	$isParagraphNode,
	type LexicalEditor,
	type NodeKey,
} from "lexical";

export function continueWriting(editor: LexicalEditor, key: NodeKey) {
	editor.focus(() => {
		const block = $getNodeByKey(key);
		if (!block) return;
		let line = block.getNextSibling();
		if (!$isParagraphNode(line)) {
			line = $createParagraphNode();
			block.insertAfter(line);
		}
		line.selectStart();
	});
}
