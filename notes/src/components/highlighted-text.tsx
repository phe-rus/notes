type Props = { text: string; needle: string };

/** Mark a search term without changing the surrounding text. */
export function HighlightedText({ text, needle }: Props) {
	if (!needle) return <>{text}</>;
	const at = text.toLowerCase().indexOf(needle);
	if (at < 0) return <>{text}</>;
	return (
		<>
			{text.slice(0, at)}
			<mark className="rounded bg-accent/15 text-inherit">
				{text.slice(at, at + needle.length)}
			</mark>
			{text.slice(at + needle.length)}
		</>
	);
}
