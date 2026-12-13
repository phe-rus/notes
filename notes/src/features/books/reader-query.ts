import { queryOptions } from "@tanstack/react-query";
import { artifactBodyQueryOptions } from "@/features/notebooks/notebook";
export const readerBodyQueryOptions = (bookId: string, chapterId?: string) =>
	chapterId
		? artifactBodyQueryOptions(chapterId)
		: queryOptions({
				queryKey: ["reader-empty-body", bookId],
				queryFn: () => "",
			});
