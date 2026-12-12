import { defineConfig } from "tsdown";

/** Kernel is built once into `dist/`; the apps import the built files by subpath (see `exports`). */
export default defineConfig({
	entry: {
		document: "src/features/document/index.ts",
		"components/icon-button": "src/components/icon-button.tsx",
		"components/floating-surface": "src/components/floating-surface.tsx",
		"utils/sheet": "src/utils/sheet.ts",
		"utils/tag-hue": "src/utils/tag-hue.ts",
		"utils/emoji": "src/utils/emoji.ts",
		"utils/blobs": "src/utils/blobs.ts",
	},
	format: "esm",
	platform: "browser",
	dts: true,
	clean: true,
});
