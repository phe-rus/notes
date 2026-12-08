import { createAtom, useSelector } from "@tanstack/react-store";

export type GraphFilters = { query: string; tag: string; folder: string };

const none: GraphFilters = { query: "", tag: "", folder: "" };

/** The header holds the graph's filters and the canvas reads them, so they live outside both. */
export const graphFilters = createAtom<GraphFilters>(none);

export const useGraphFilters = () => useSelector(graphFilters);
export const setGraphFilters = (patch: Partial<GraphFilters>) =>
	graphFilters.set({ ...graphFilters.get(), ...patch });
export const clearGraphFilters = () => graphFilters.set(none);
