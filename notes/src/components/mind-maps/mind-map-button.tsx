import { IconButton } from "@notables/kernel/components/icon-button";
import { NetworkIcon } from "@passui/icons/network";
import { useNavigate } from "@tanstack/react-router";
import { setGraphFilters } from "@/features/mind-maps/filters";

export function MindMapButton({ id }: { id: string }) {
	const navigate = useNavigate();

	return (
		<IconButton
			label="Mind map"
			onClick={() => {
				setGraphFilters({ query: "", tag: "" });
				void navigate({ to: "/graph", search: { map: id } });
			}}
		>
			<NetworkIcon />
		</IconButton>
	);
}
