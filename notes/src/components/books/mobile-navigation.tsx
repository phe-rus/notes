import { HeadphonesIcon } from "@passui/icons/headphones";
import { HomeIcon } from "@passui/icons/home";
import { LibraryIcon } from "@passui/icons/library";
import { SearchIcon } from "@passui/icons/search";
import { StoreIcon } from "@passui/icons/store";
import { cn } from "@passui/react/cn";
import { Link, useRouterState, useSearch } from "@tanstack/react-router";

const ITEM = cn(
	"flex min-w-0 flex-1 flex-col items-center justify-center",
	"gap-0.5 rounded-3xl text-caption2 font-semibold text-label-secondary",
	"no-underline aria-[current=page]:bg-accent-soft",
	"aria-[current=page]:text-accent-text",
);

/** PhoneBook.dc.html supplies the five destinations and dimensions. */
export function BooksMobileNavigation() {
	const path = useRouterState({ select: (state) => state.location.pathname });
	const store = useSearch({ from: "/_notes/books/store", shouldThrow: false });
	if (path.startsWith("/books/read/")) return null;

	return (
		<nav
			aria-label="Books"
			className="books-mobile-nav fixed z-20 flex p-1.25 md:hidden"
		>
			<Link
				to="/books"
				className={ITEM}
				aria-current={
					path === "/books" || path === "/books/" ? "page" : undefined
				}
			>
				<HomeIcon className="size-3.5" />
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
				<LibraryIcon className="size-3.5" />
				<span>Library</span>
			</Link>
			<Link
				to="/books/store"
				search={{ q: "", source: "all", run: false }}
				className={ITEM}
				aria-current={
					(path === "/books/store" && !store?.focus) ||
					path === "/books/sources"
						? "page"
						: undefined
				}
			>
				<StoreIcon className="size-3.5" />
				<span>Store</span>
			</Link>
			<button
				type="button"
				disabled
				title="Audiobook playback is not implemented yet"
				className={`${ITEM} opacity-50`}
			>
				<HeadphonesIcon className="size-3.5" />
				<span>Audiobooks</span>
			</button>
			<Link
				to="/books/store"
				search={{ q: "", source: "all", run: false, focus: true }}
				className={ITEM}
				aria-current={
					path === "/books/store" && store?.focus ? "page" : undefined
				}
			>
				<SearchIcon className="size-3.5" />
				<span>Search</span>
			</Link>
		</nav>
	);
}
