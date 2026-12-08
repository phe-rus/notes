import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

/**
 * Keeps a photo or recording in the notebook as its own sealed file and returns
 * its id, so a note's text holds the id and not the bytes. Returns null where
 * there is no notebook to keep it in (a browser tab, a release build before the
 * keychain exists); the caller then keeps the bytes in the note, as before.
 */
export async function keepBlob(blob: Blob): Promise<string | null> {
	if (!isTauri()) return null;
	try {
		return await invoke<string>(
			"save_blob",
			new Uint8Array(await blob.arrayBuffer()),
		);
	} catch {
		return null;
	}
}

/** The bytes as a `data:` URL, for the cases where they stay in the note. */
export function toDataUrl(blob: Blob) {
	return new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}

/** One object URL per attachment for as long as the app runs, shared by every view of it. */
const urls = new Map<string, Promise<string>>();

function blobUrl(id: string, mime: string) {
	let url = urls.get(id);
	if (!url) {
		url = invoke<ArrayBuffer>("load_blob", { id }).then((bytes) =>
			URL.createObjectURL(new Blob([bytes], { type: mime })),
		);
		urls.set(id, url);
		url.catch(() => urls.delete(id));
	}

	return url;
}

/**
 * Where to play or show an attachment: its file in the notebook when it has an
 * id, else the bytes the note carries itself. Empty until the file is read.
 */
export function useBlobUrl(blobId: string, mime: string, inline: string) {
	const [url, setUrl] = useState("");
	useEffect(() => {
		if (!blobId) return;
		let live = true;
		blobUrl(blobId, mime).then(
			(found) => live && setUrl(found),
			() => live && setUrl(""),
		);

		return () => {
			live = false;
		};
	}, [blobId, mime]);

	return blobId ? url : inline;
}

export type PickedImage = {
	src: string;
	blobId: string;
	mime: string;
	alt: string;
};

/** The desktop uses its native chooser; browser hosts use their file input. */
export async function pickImages(
	multiple = false,
): Promise<PickedImage[] | null> {
	return isTauri() ? invoke<PickedImage[]>("pick_images", { multiple }) : null;
}
