const LONGEST_SIDE = 320;

/**
 * A chosen picture, shrunk to a small PNG data URL (longest side 320 px, transparent kept), so
 * it stays light in settings and in every receipt it is printed on. Rejects what is not a picture.
 */
export async function shrinkLogo(file: File): Promise<string> {
	if (!file.type.startsWith("image/"))
		throw new Error("Choose a picture file.");
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(
		1,
		LONGEST_SIDE / Math.max(bitmap.width, bitmap.height),
	);
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(bitmap.width * scale));
	canvas.height = Math.max(1, Math.round(bitmap.height * scale));
	canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	const url = canvas.toDataURL("image/png");
	if (url.length > 190_000)
		throw new Error("That picture is too detailed. Try a simpler one.");

	return url;
}
