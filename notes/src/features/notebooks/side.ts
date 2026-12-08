import { useRouterState } from "@tanstack/react-router";
import { createAtom, useSelector } from "@tanstack/react-store";
import { useEffect } from "react";

export type Side = "notes" | "books";

const KEY = "notables:side";

function read(): Side {
	try {
		return localStorage.getItem(KEY) === "books" ? "books" : "notes";
	} catch {
		return "notes";
	}
}

/** The side the window was last on: Notes or Books. It is remembered between launches. */
export const sideAtom = createAtom<Side>(read());

export function setSide(side: Side) {
	sideAtom.set(side);
	try {
		localStorage.setItem(KEY, side);
	} catch {
		/* The side lasts until the window closes when storage is unavailable. */
	}
}

/**
 * Which side the window shows. Reading pages belong to Books and note pages to
 * Notes; Search, Settings and Recently deleted belong to both, so they keep the
 * side you came from.
 */
export function useSide(): Side {
	const stored = useSelector(sideAtom);
	const path = useRouterState({ select: (s) => s.location.pathname });
	const owner: Side | null = path.startsWith("/books")
		? "books"
		: /^\/(search|settings|trash|unlock)/.test(path)
			? null
			: "notes";
	useEffect(() => {
		if (owner && owner !== stored) setSide(owner);
	}, [owner, stored]);
	return owner ?? stored;
}
