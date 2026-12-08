import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { messageOf } from "@/features/security/status";
import { preferences } from "@/features/settings/preferences";
import { invokeCommand } from "@/lib/platform";
import type { Artifact } from "./notebook";

export function NoteConnections({ note }: { note: Artifact }) {
	const prefs = useSelector(preferences);
	const result = useQuery({
		queryKey: ["connections", note.id],
		enabled: prefs.backlinks && !note.sensitive,
		queryFn: () =>
			invokeCommand<{ outgoing: Artifact[]; incoming: Artifact[] }>(
				"note_connections",
				{ args: { id: note.id } },
			),
	});
	if (!prefs.backlinks || note.sensitive) return null;
	return (
		<section
			aria-label="Connected notes"
			className="mt-2 grid gap-1.5 border-t border-separator/40 pt-2 font-sans"
		>
			<div className="flex items-center justify-between">
				<Text size="caption" weight="medium">
					Connected notes
				</Text>
				<Link
					to="/graph"
					className="text-caption2 text-accent-text no-underline"
				>
					View graph
				</Link>
			</div>
			{result.isError && (
				<p role="alert" className="text-footnote text-danger">
					{messageOf(result.error)}
				</p>
			)}
			{result.isPending && (
				<Text size="caption2" tone="secondary">
					Finding connections…
				</Text>
			)}
			{result.data && (
				<div className="grid grid-cols-2 gap-x-4 gap-y-1">
					{[
						{ title: "Links from here", notes: result.data.outgoing },
						{ title: "Links to this note", notes: result.data.incoming },
					].map(({ title, notes }) => (
						<div key={title}>
							<Text size="caption2" tone="secondary">
								{title}
							</Text>
							<div className="grid gap-0.5">
								{notes.map((a) => (
									<Link
										key={a.id}
										to="/note/$id"
										params={{ id: a.id }}
										className="truncate text-caption text-accent-text no-underline"
									>
										{a.name}
									</Link>
								))}
								{notes.length === 0 && (
									<Text size="caption2" tone="secondary">
										None yet
									</Text>
								)}
							</div>
						</div>
					))}
				</div>
			)}
		</section>
	);
}

export { ConnectionsGraph } from "./connections-graph";
