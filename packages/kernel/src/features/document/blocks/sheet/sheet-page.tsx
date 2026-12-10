import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { emptyData, type SheetData, textOf } from "./sheet-model";
import { SheetGrid, type SheetHost } from "./sheet-view";

type Doc = { root: { children?: Array<Record<string, unknown>> } };

const parse = (body: string): Doc | null => {
	try {
		const doc = JSON.parse(body) as Doc;

		return Array.isArray(doc?.root?.children) ? doc : null;
	} catch {
		return null;
	}
};

/** The first sheet in a body, and where it sits. */
function sheetAt(doc: Doc) {
	const children = doc.root.children ?? [];
	const at = children.findIndex((node) => node.type === "sheet");

	return { children, at };
}

/**
 * A body that is a spreadsheet and nothing else: a title, one sheet, and empty lines.
 * Such a note opens as the sheet itself, filling the page, not as text with a box in it.
 */
export function isSheetBody(body: string) {
	const doc = parse(body);
	if (!doc) return false;
	const { children, at } = sheetAt(doc);
	if (at < 0) return false;

	return children.every((node, index) => {
		if (index === at) return true;
		if (node.type === "heading") return index < at;
		if (node.type !== "paragraph") return false;
		const kids = (node.children as Array<{ text?: string }> | undefined) ?? [];

		return kids.every((kid) => !kid.text?.trim());
	});
}

/** The whole page of a sheet note: the spreadsheet fills it, saved as the note's body. */
export function SheetPage({
	body,
	onSave,
	suspended = false,
}: {
	body: string;
	onSave: (body: string, plain: string) => Promise<unknown> | undefined;
	suspended?: boolean;
}) {
	const doc = useMemo(() => parse(body), [body]);
	const [data, setData] = useState<SheetData>(() => {
		const parsed = doc ? sheetAt(doc) : null;
		const found = parsed?.children[parsed.at]?.data as SheetData | undefined;

		return found?.sheets?.length ? found : emptyData();
	});
	const latest = useRef(data);
	latest.current = data;
	// Each change is kept so Undo and Redo walk back and forward through them.
	const past = useRef<SheetData[]>([]);
	const future = useRef<SheetData[]>([]);
	const dirty = useRef(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const saveRef = useRef(onSave);
	saveRef.current = onSave;
	const docRef = useRef(doc);
	docRef.current = doc;

	const flush = useCallback(() => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
		if (!dirty.current || !docRef.current) return;
		dirty.current = false;
		const copy = JSON.parse(JSON.stringify(docRef.current)) as Doc;
		const { children, at } = sheetAt(copy);
		if (at < 0) return;
		children[at] = { ...children[at], data: latest.current };
		const title = children
			.filter((node) => node.type === "heading")
			.map((node) =>
				((node.children as Array<{ text?: string }> | undefined) ?? [])
					.map((kid) => kid.text ?? "")
					.join(""),
			)
			.join("\n");
		void saveRef.current(
			JSON.stringify(copy),
			`${title}\n${textOf(latest.current)}`,
		);
	}, []);

	const commit = useCallback(
		(next: SheetData, remember: boolean) => {
			if (remember) {
				past.current.push(latest.current);
				if (past.current.length > 200) past.current.shift();
				future.current = [];
			}
			latest.current = next;
			setData(next);
			dirty.current = true;
			if (timer.current) clearTimeout(timer.current);
			timer.current = setTimeout(flush, 500);
		},
		[flush],
	);

	// Whatever is waiting is written when the page is left or the window closes.
	useEffect(() => {
		window.addEventListener("pagehide", flush);

		return () => {
			window.removeEventListener("pagehide", flush);
			flush();
		};
	}, [flush]);

	const host = useMemo<SheetHost>(
		() => ({
			get data() {
				return latest.current;
			},
			update: (change) => commit(change(latest.current), true),
			undo: () => {
				const back = past.current.pop();
				if (!back) return;
				future.current.push(latest.current);
				commit(back, false);
			},
			redo: () => {
				const forward = future.current.pop();
				if (!forward) return;
				past.current.push(latest.current);
				commit(forward, false);
			},
		}),
		[commit],
	);
	// The grid reads `host.data` on every render, which is the state above.
	const shown: SheetHost = { ...host, data };

	if (suspended) return null;

	return (
		<div className="h-full min-h-0 pt-12 font-sans">
			<div className="h-full min-h-0 border-t border-separator/60 bg-paper">
				<SheetGrid host={shown} />
			</div>
		</div>
	);
}
