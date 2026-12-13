import { useSelector } from "@tanstack/react-store";
import { preferences } from "./preferences";

export function useProfile() {
	const { displayName } = useSelector(preferences);
	const name = displayName.trim();

	return {
		name: name || "Local",
		initial: (name || "L").slice(0, 1).toUpperCase(),
		named: name !== "",
	};
}
