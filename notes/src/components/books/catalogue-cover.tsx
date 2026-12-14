import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { BookSource, CatalogItem } from "@/features/books/library";
import { invokeCommand } from "@/lib/platform";
import { BookCover } from "./book-cover";

/** Source thumbnails are fetched natively, near the viewport, and cached as data URLs. */
export function CatalogueCover({
	source,
	item,
	className,
	feature = false,
}: {
	source: BookSource;
	item: CatalogItem;
	className?: string;
	feature?: boolean;
}) {
	const host = useRef<HTMLDivElement>(null);
	const coverUrl =
		item.coverUrl ??
		(source.kind === "archive"
			? `https://archive.org/services/img/${encodeURIComponent(item.remoteId)}`
			: null);
	const [visible, setVisible] = useState(false);
	useEffect(() => {
		if (!host.current) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				setVisible(true);
				observer.disconnect();
			},
			{ rootMargin: "160px" },
		);
		observer.observe(host.current);
		return () => observer.disconnect();
	}, []);
	const { data } = useQuery({
		queryKey: ["catalogue-cover", source.id, coverUrl],
		queryFn: () =>
			invokeCommand<string>("books_catalogue_cover", {
				args: { sourceId: source.id, coverUrl },
			}),
		enabled: visible && !!coverUrl && source.enabled,
		staleTime: Infinity,
		gcTime: 30 * 60_000,
		retry: false,
		meta: { toastError: false },
	});
	return (
		<div ref={host} className={className}>
			<BookCover
				title={item.title}
				author={item.author}
				image={data ?? undefined}
				feature={feature}
				className="w-full"
			/>
		</div>
	);
}
