/** The page opens from the note's card, or from its row beside the page. */
export function watchPageOrigin() {
	document.addEventListener(
		"click",
		(event) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			const source = target.closest("a, button");
			if (
				!source?.matches('[data-slot="sidebar-menu-button"]') &&
				!source?.getAttribute("href")?.startsWith("/")
			)
				return;
			const page = document.querySelector<HTMLElement>(
				"[data-navigation-surface]",
			);
			if (!source || !page) return;
			const box = page.getBoundingClientRect();
			if (!box.width || !box.height) {
				for (const name of ["x", "y", "scale-x", "scale-y", "radius"])
					document.documentElement.style.removeProperty(`--page-${name}`);
				return;
			}
			const from = source.getBoundingClientRect();
			if (!from.width || !from.height) return;
			const inside = page.contains(source);
			const width = inside ? Math.min(from.width, box.width) : 40;
			const height = inside ? Math.min(from.height, box.height) : 40;
			const x = Math.max(0, Math.min(from.left - box.left, box.width - width));
			const y = Math.max(0, Math.min(from.top - box.top, box.height - height));
			const style = document.documentElement.style;
			style.setProperty("--page-x", `${x}px`);
			style.setProperty("--page-y", `${y}px`);
			style.setProperty("--page-scale-x", String(width / box.width));
			style.setProperty("--page-scale-y", String(height / box.height));
			style.setProperty(
				"--page-radius",
				`${18 / Math.min(width / box.width, height / box.height)}px`,
			);
		},
		true,
	);
}
