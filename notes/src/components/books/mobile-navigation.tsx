import { DownloadIcon } from "@passui/icons";
import { HomeIcon } from "@passui/icons/home";
import { LibraryIcon } from "@passui/icons/library";
import { SearchIcon } from "@passui/icons/search";
import { StoreIcon } from "@passui/icons/store";
import { cn } from "@passui/react/cn";
import { Link, useRouterState, useSearch } from "@tanstack/react-router";

const ITEM = cn(
	"relative z-10 flex min-w-0 flex-1 flex-col items-center",
	"justify-center rounded-full text-caption2 font-medium text-label-secondary",
	"no-underline",
	"data-[selected=true]:text-accent-text py-1.25",
	"transition-colors duration-150 ease-out motion-reduce:transition-none",
	"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
);

/** PhoneBook.dc.html supplies the five destinations and dimensions. */
export function BooksMobileNavigation() {
	const path = useRouterState({ select: (state) => state.location.pathname });
	const store = useSearch({ from: "/_notes/books/store", shouldThrow: false });
	const selected =
		path === "/books" || path === "/books/"
			? 0
			: path === "/books/store"
				? store?.focus
					? 4
					: 2
				: path === "/books/sources"
					? 2
					: 1;
	if (path.startsWith("/books/read/")) return null;

	return (
		<nav
			aria-label="Books"
			className="books-mobile-nav fixed z-20 flex h-fit! p-1 md:hidden"
		>
			<span aria-hidden="true" className="pointer-events-none absolute inset-1">
				<span
					className={cn(
						"block h-full w-1/5 rounded-full bg-fill/60 transition-transform duration-200",
						"ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
					)}
					style={{ transform: `translateX(${selected * 100}%)` }}
				/>
			</span>
			<Link
				activeOptions={{
					exact: true,
					includeSearch: true,
					explicitUndefined: true,
				}}
				data-selected={selected === 0}
				to="/books"
				className={ITEM}
				aria-current={
					path === "/books" || path === "/books/" ? "page" : undefined
				}
			>
				<HomeIcon className="size-5" />
				<span className="text-[10px]!">Home</span>
			</Link>
			<Link
				activeOptions={{
					exact: true,
					includeSearch: true,
					explicitUndefined: true,
				}}
				data-selected={selected === 1}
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
				<LibraryIcon className="size-5" />
				<span className="text-[10px]!">Library</span>
			</Link>
			<Link
				activeOptions={{
					exact: true,
					includeSearch: true,
					explicitUndefined: true,
				}}
				data-selected={selected === 2}
				to="/books/store"
				search={{ q: "", source: "all", run: false, focus: undefined }}
				className={ITEM}
				aria-current={
					(path === "/books/store" && !store?.focus) ||
					path === "/books/sources"
						? "page"
						: undefined
				}
			>
				<StoreIcon className="size-5" />
				<span className="text-[10px]!">Store</span>
			</Link>
			<button
				type="button"
				disabled
				title="Audiobook playback is not implemented yet"
				className={cn(ITEM, "opacity-50")}
			>
				<DownloadIcon className="size-5" />
				<span className="text-[10px]!">Downloads</span>
			</button>
			<Link
				activeOptions={{
					exact: true,
					includeSearch: true,
					explicitUndefined: true,
				}}
				data-selected={selected === 4}
				to="/books/store"
				search={{ q: "", source: "all", run: false, focus: true }}
				className={ITEM}
				aria-current={
					path === "/books/store" && store?.focus ? "page" : undefined
				}
			>
				<SearchIcon className="size-5" />
				<span className="text-[10px]!">Search</span>
			</Link>
		</nav>
	);
}
