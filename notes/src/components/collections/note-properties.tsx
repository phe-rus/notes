import { Text } from "@passui/react/text";
import { PropertyCell } from "@/components/collections/property-cell";
import type { Artifact } from "@/features/notebooks/notebook";
import { kindIcon } from "@/features/notebooks/property-kinds";

type Props = {
	note: Artifact;
	folder: Artifact | undefined;
};
export function NoteProperties({ note, folder }: Props) {
	const schema = folder?.database;
	if (!schema?.properties.length) return null;
	return (
		<section
			aria-label="Note properties"
			className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-separator/40 pb-3 font-sans sm:grid-cols-4"
		>
			{schema.properties.map((p) => {
				const Icon = kindIcon(p.kind);
				return (
					<div key={p.id} className="flex min-w-0 flex-col gap-0.5">
						<Text
							size="caption2"
							tone="secondary"
							className="flex min-w-0 items-center gap-1"
						>
							<Icon aria-hidden className="size-3 shrink-0 opacity-70" />
							<span className="truncate">{p.name}</span>
						</Text>
						<PropertyCell row={note} property={p} presentation="note" />
					</div>
				);
			})}
		</section>
	);
}
