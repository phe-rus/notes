import { HomeIcon } from "@passui/icons/home";
import { LibraryIcon } from "@passui/icons/library";
import { StoreIcon } from "@passui/icons/store";
import { Link, useRouterState } from "@tanstack/react-router";

const ITEM =
	"flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 text-caption2 text-label-secondary no-underline aria-[current=page]:font-semibold aria-[current=page]:text-accent-text";

/** Compact, solid mobile navigation. The immersive reader keeps its own controls. */
export function BooksMobileNavigation() {
	const path = useRouterState({ select: (state) => state.location.pathname });
	if (path.startsWith("/books/read/")) return null;
	return (
		<nav
			aria-label="Books"
			className="books-mobile-nav fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-separator bg-(--window) pb-[env(safe-area-inset-bottom)] md:hidden"
		>
			<Link
				to="/books"
				className={ITEM}
				aria-current={
					path === "/books" || path === "/books/" ? "page" : undefined
				}
			>
				<HomeIcon className="size-4.5" />
				<span>Home</span>
			</Link>
			<Link
				to="/books/library"
				className={ITEM}
				aria-current={
					path === "/books/library" ||
					path.startsWith("/books/book/") ||
					path.startsWith("/books/author/")
						? "page"
						: undefined
				}
			>
				<LibraryIcon className="size-4.5" />
				<span>Library</span>
			</Link>
			<Link
				to="/books/store"
				search={{ q: "", source: "all", run: false }}
				className={ITEM}
				aria-current={
					path === "/books/store" || path === "/books/sources"
						? "page"
						: undefined
				}
			>
				<StoreIcon className="size-4.5" />
				<span>Store</span>
			</Link>
		</nav>
	);
}
