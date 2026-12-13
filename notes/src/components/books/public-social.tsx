import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import type { LibraryEntry } from "@/features/books/library";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";

const response = z.object({
	comments: z.array(
		z.object({
			id: z.string(),
			author: z.string(),
			text: z.string(),
			createdAt: z.union([z.string(), z.number()]),
		}),
	),
	liked: z.boolean().optional(),
	likes: z.number().optional(),
});
export function PublicSocial({ entry }: { entry: LibraryEntry }) {
	const client = useQueryClient();
	const [panel, setPanel] = useState<"comments" | "report" | null>(null);
	const [text, setText] = useState("");
	const [reason, setReason] = useState("copyright");
	const [key, setKey] = useState(() => crypto.randomUUID());
	const comments = useQuery({
		queryKey: ["publication-comments", entry.id],
		queryFn: async () =>
			response.parse(
				await invokeCommand("books_social", {
					args: { id: entry.id, action: "comments" },
				}),
			),
		enabled:
			!!entry.social?.comments &&
			(panel === "comments" || !!entry.social?.like),
		retry: false,
	});
	const send = useMutation({
		mutationFn: ({
			action,
			body,
		}: {
			action: string;
			body: Record<string, unknown>;
		}) =>
			invokeCommand("books_social", {
				args: { id: entry.id, action, body: { ...body, idempotencyKey: key } },
			}),
		onSuccess: (_acknowledged, { action, body }) => {
			if (action === "like") {
				client.setQueryData<z.infer<typeof response>>(
					["publication-comments", entry.id],
					(current) => ({
						...current,
						comments: current?.comments ?? [],
						liked: body.liked === true,
					}),
				);
			}
			setText("");
			setKey(crypto.randomUUID());
			void client.invalidateQueries({
				queryKey: ["publication-comments", entry.id],
			});
		},
	});
	if (!entry.social || entry.origin === "preview") return null;
	return (
		<div className="flex flex-wrap gap-2">
			{entry.social.comments && (
				<Button
					size="sm"
					variant="secondary"
					onClick={() => {
						send.reset();
						setPanel("comments");
					}}
				>
					Comments
				</Button>
			)}
			{entry.social.like && (
				<Button
					size="sm"
					variant="secondary"
					disabled={send.isPending}
					onClick={() =>
						send.mutate({
							action: "like",
							body: { liked: !(comments.data?.liked ?? false) },
						})
					}
				>
					{comments.data?.liked ? "Unlike publication" : "Like publication"}
				</Button>
			)}
			{entry.social.report && (
				<Button
					size="sm"
					variant="ghost"
					onClick={() => {
						send.reset();
						setPanel("report");
					}}
				>
					Report
				</Button>
			)}
			<Dialog
				open={!!panel}
				onOpenChange={({ open }) => {
					if (!open) {
						setPanel(null);
						setText("");
					}
				}}
			>
				<DialogContent className="mx-4 max-h-[80dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl p-4">
					<DialogTitle>
						{panel === "comments"
							? "Public comments"
							: "Report this publication"}
					</DialogTitle>
					<Text size="caption" tone="secondary" className="whitespace-normal">
						Actions go to this publication's connected source using your source
						account. Your private reading notes are not sent.
					</Text>
					{panel === "comments" && (
						<div className="flex flex-col gap-3">
							{comments.isPending && (
								<Text role="status">Loading comments…</Text>
							)}
							{comments.isError && (
								<Text role="alert" tone="danger">
									{messageOf(comments.error)}
								</Text>
							)}
							{comments.data?.comments.map((comment) => (
								<article key={comment.id} className="rounded-xl bg-fill/40 p-3">
									<Text size="footnote" weight="semibold">
										{comment.author}
									</Text>
									<Text size="footnote" className="whitespace-normal">
										{comment.text}
									</Text>
								</article>
							))}
							{comments.data?.comments.length === 0 && (
								<Text tone="secondary">No comments yet.</Text>
							)}
						</div>
					)}
					<form
						className="flex flex-col gap-3"
						onSubmit={(e) => {
							e.preventDefault();
							send.mutate({
								action: panel === "comments" ? "comment" : "report",
								body:
									panel === "comments" ? { text } : { reason, details: text },
							});
						}}
					>
						{panel === "report" && (
							<Select
								aria-label="Report reason"
								value={reason}
								onValueChange={(v) => setReason(v ?? "copyright")}
								items={[
									{ value: "copyright", label: "Copyright or licence concern" },
									{ value: "abuse", label: "Abuse or harassment" },
									{ value: "content", label: "Content concern" },
									{ value: "broken", label: "Broken or misleading book" },
								]}
							/>
						)}
						<Textarea
							aria-label={
								panel === "comments" ? "Your public comment" : "Report details"
							}
							placeholder={
								panel === "comments" ? "Write a comment" : "Describe the issue"
							}
							value={text}
							onChange={(e) => setText(e.target.value)}
							maxLength={4000}
							required
						/>
						<Button size="sm" disabled={send.isPending || !text.trim()}>
							{send.isPending
								? "Sending…"
								: panel === "comments"
									? "Post comment"
									: "Submit report"}
						</Button>
					</form>
					{send.isSuccess && (
						<Text role="status" tone="secondary">
							The source acknowledged your action.
						</Text>
					)}
					{send.isError && (
						<Text role="alert" tone="danger">
							{messageOf(send.error)}
						</Text>
					)}
				</DialogContent>
			</Dialog>
			{send.isError && !panel && (
				<Text role="alert" tone="danger">
					{messageOf(send.error)}
				</Text>
			)}
		</div>
	);
}
