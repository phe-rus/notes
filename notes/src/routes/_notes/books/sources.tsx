import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SourceCredential } from "@/components/books/source-credential";
import {
	type BookSource,
	useLibrary,
	useLibraryMutation,
} from "@/features/books/library";
import { messageOf } from "@/features/security/status";
export const Route = createFileRoute("/_notes/books/sources")({
	staticData: { title: "Sources" },
	component: RouteComponent,
});
function RouteComponent() {
	const { data } = useLibrary();
	const [name, setName] = useState("");
	const [endpoint, setEndpoint] = useState("");
	const [kind, setKind] = useState("opds");
	const save = useLibraryMutation<BookSource>("books_source_save");
	const remove = useLibraryMutation("books_source_remove");
	return (
		<section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-4 pb-24 sm:px-6">
			<Text tone="secondary" className="whitespace-normal">
				Sources sit alongside each other. Adding one keeps Notables and your
				other catalogues in place.
			</Text>
			<div className="flex flex-col gap-3">
				{data.sources.map((source) => (
					<div
						key={source.id}
						className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paper p-4 ring-1 ring-separator/50"
					>
						<div className="min-w-0 flex-1">
							<Text weight="semibold">{source.name}</Text>
							<Text
								size="caption"
								tone="secondary"
								className="break-all whitespace-normal"
							>
								{source.endpoint ??
									"The Notables catalogue is not connected yet."}
							</Text>
							{source.builtin && (
								<Text size="caption" tone="secondary">
									Default source · additional sources do not replace it
								</Text>
							)}
						</div>
						{source.endpoint && source.kind !== "archive" && (
							<SourceCredential source={source} />
						)}
						{!source.builtin && (
							<>
								<Switch
									aria-label={`Enable ${source.name}`}
									size="sm"
									checked={source.enabled}
									onCheckedChange={(enabled) =>
										save.mutate({ source: { ...source, enabled } })
									}
								/>
								<Button
									size="xs"
									variant="ghost"
									onClick={() => remove.mutate({ id: source.id })}
								>
									Remove source
								</Button>
							</>
						)}
					</div>
				))}
			</div>
			<form
				className="flex flex-col gap-3 rounded-xl bg-paper p-4 ring-1 ring-separator/50"
				onSubmit={(e) => {
					e.preventDefault();
					save.mutate(
						{
							source: {
								id: "",
								name: name.trim(),
								kind,
								endpoint:
									kind === "archive" ? "https://archive.org" : endpoint.trim(),
								enabled: true,
								builtin: false,
							},
						},
						{
							onSuccess: () => {
								setName("");
								setEndpoint("");
							},
						},
					);
				}}
			>
				<Text weight="semibold">Add a source</Text>
				<Input
					aria-label="Source name"
					placeholder="Source name"
					value={name}
					onChange={(e) => setName(e.target.value)}
					required
					maxLength={100}
				/>
				<Select
					aria-label="Source type"
					value={kind}
					onValueChange={(value) => setKind(value ?? "opds")}
					items={[
						{ value: "opds", label: "OPDS 2 catalogue / compatible API" },
						{ value: "archive", label: "Internet Archive" },
					]}
				/>
				{kind === "opds" && (
					<Input
						type="url"
						aria-label="Catalogue URL"
						placeholder="https://…/catalogue"
						value={endpoint}
						onChange={(e) => setEndpoint(e.target.value)}
						required
					/>
				)}
				<Text size="caption" tone="secondary" className="whitespace-normal">
					A catalogue connection does not grant redistribution rights. Each book
					keeps its own source and licence evidence.
				</Text>
				<Button type="submit" size="sm" disabled={save.isPending}>
					{save.isPending ? "Saving…" : "Add source"}
				</Button>
			</form>
			{(save.isError || remove.isError) && (
				<Text role="alert" tone="danger">
					{messageOf(save.error ?? remove.error)}
				</Text>
			)}
		</section>
	);
}
