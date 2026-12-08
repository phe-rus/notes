import { useTrash } from "./trash";
import { TrashErase } from "./trash-erase";

/** Empty sits in the page header with the other screens' controls. */
export function TrashHeaderTools() {
	const { entries, emptyAll } = useTrash();
	if (entries.length === 0) return null;
	return (
		<TrashErase
			text
			label="Empty"
			isDisabled={emptyAll.isPending}
			isPending={emptyAll.isPending}
			onErase={() => emptyAll.mutateAsync()}
		/>
	);
}
