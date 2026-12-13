import { toast } from "@/lib/toast";
/** Only catalogue-backed public links may be shared by the consumer library. */
export async function shareBook(_bookId: string, _title: string) {
	toast.error("This private manuscript has no published link.");
}
