import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useState } from "react";
import { type BookSource, useLibraryMutation } from "@/features/books/library";
import { messageOf } from "@/features/security/status";
export function SourceCredential({ source }: { source: BookSource }) {
	const [open, setOpen] = useState(false);
	const [token, setToken] = useState("");
	const saving = useLibraryMutation("books_source_credential");
	return (
		<>
			<Button
				size="xs"
				variant="secondary"
				onClick={() => {
					saving.reset();
					setOpen(true);
				}}
			>
				Access token
			</Button>
			<Dialog
				open={open}
				onOpenChange={({ open }) => {
					setOpen(open);
					if (!open) setToken("");
				}}
			>
				<DialogContent className="mx-4 w-[calc(100%-2rem)] max-w-md rounded-2xl p-4">
					<DialogTitle>{source.name} access</DialogTitle>
					<form
						className="flex flex-col gap-3"
						onSubmit={(event) => {
							event.preventDefault();
							saving.mutate(
								{ id: source.id, token },
								{
									onSuccess: () => {
										setToken("");
										setOpen(false);
									},
								},
							);
						}}
					>
						<Text
							size="footnote"
							tone="secondary"
							className="break-all whitespace-normal"
						>
							{source.endpoint}
						</Text>
						<Input
							type="password"
							aria-label="Source access token"
							autoComplete="off"
							value={token}
							onChange={(e) => setToken(e.target.value)}
							placeholder="Bearer access token"
						/>
						<Text size="caption" tone="secondary" className="whitespace-normal">
							The token is kept by the native app and sent only to this source's
							origin. Leave it empty to remove saved credentials.
						</Text>
						<Button type="submit" size="sm" disabled={saving.isPending}>
							Save access
						</Button>
						{saving.isError && (
							<Text role="alert" tone="danger">
								{messageOf(saving.error)}
							</Text>
						)}
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
