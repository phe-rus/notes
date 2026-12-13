import { CollectionViewMenu } from "@/components/collections/collection-view-menu";
import { TrashErase } from "@/components/trash/trash-erase";
import { useTrash } from "@/features/trash/trash";

/** Empty sits in the page header with the other screens' controls. */
export function TrashHeaderTools() {
	const { entries, emptyAll } = useTrash();
	return (
		<>
			<CollectionViewMenu ordering={false} />
			{entries.length > 0 && (
				<TrashErase
					text
					label="Empty"
					isDisabled={emptyAll.isPending}
					isPending={emptyAll.isPending}
					onErase={() => emptyAll.mutateAsync()}
				/>
			)}
		</>
	);
}
