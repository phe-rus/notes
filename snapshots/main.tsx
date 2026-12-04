// Renders one design screen: /design/index.html?screen=<category>/<name>
// Screens are plain PassUI components in design/screens/<category>/<name>.tsx
// whose default export draws one fixed-size frame.
import "./design.css";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

const screens = import.meta.glob<{ default: ComponentType }>("./*/*.tsx");
const name = new URLSearchParams(location.search).get("screen") ?? "";
const load = screens[`./${name}.tsx`];
const root = document.getElementById("root");

if (!root) throw new Error("missing #root");

if (!load) {
	root.textContent = `No screen "${name}". Known: ${Object.keys(screens).join(", ")}`;
} else {
	const { default: Screen } = await load();
	createRoot(root).render(<Screen />);
	// The snapshot script waits for this marker so fonts and layout have settled.
	await document.fonts.ready;
	requestAnimationFrame(() => {
		document.body.dataset.ready = "true";
	});
}
