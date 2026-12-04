// Icon candidates, mono and duo, so Apple-standard glyphs are chosen by eye, not by name.
import { Text } from "@passui/react/text";
import type { ComponentType } from "react";

const names = [
	"folder", "folder-closed", "folder-open", "folder-add", "note", "doc", "article", "sticky",
	"journal", "book", "ebook", "story", "chapters", "library", "wallet", "trash",
	"delete", "recycle", "restore", "history", "recent", "time", "canvas", "draw",
	"pen", "edit", "sidebar", "view-tree", "list", "check-list", "checklist", "attachment",
	"paragraph", "heading", "bold", "italic", "quote", "lock", "private", "encrypt",
	"security-lock", "search", "more", "plus", "chevron-right", "tag", "pin", "star",
	"inbox", "archive", "folder-archive", "layers", "index", "typeset", "highlighter", "hash",
];

type Icon = ComponentType<{ className?: string; tone?: "mono" | "duo"; size?: number }>;

const modules = import.meta.glob<Record<string, Icon>>(
	"../../node_modules/@passui/icons/dist/*.js",
	{ eager: true },
);

const icons = names.map((name) => {
	const mod = modules[`../../node_modules/@passui/icons/dist/${name}.js`];
	const Icon = mod ? (Object.values(mod).find((v) => v && typeof v !== "string") as Icon | undefined) : undefined;
	return { name, Icon };
});

export default function Icons() {
	return (
		<div className="bg-background p-8 font-sans text-label" style={{ width: 1280, height: 900 }}>
			<Text as="h1" size="title2" weight="semibold" className="mb-1">
				Icon candidates
			</Text>
			<Text size="footnote" tone="secondary" className="mb-5">
				Left: mono. Right: duo. Pick the closest to SF Symbols for each role.
			</Text>
			<div className="grid grid-cols-8 gap-x-3 gap-y-4">
				{icons.map(({ name, Icon }) => (
					<div key={name} className="flex flex-col items-center gap-1.5">
						<div className="flex items-center gap-3 text-label">
							{Icon ? (
								<>
									<Icon size={22} tone="mono" />
									<Icon size={22} tone="duo" />
								</>
							) : (
								<Text size="caption" tone="danger">
									missing
								</Text>
							)}
						</div>
						<Text as="span" size="caption" tone="secondary">
							{name}
						</Text>
					</div>
				))}
			</div>
		</div>
	);
}
