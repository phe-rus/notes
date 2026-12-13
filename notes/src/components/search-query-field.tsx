import { SearchField } from "@passui/react/search-field";
import { useEffect, useState } from "react";

type Props = {
	value: string;
	onChange: (value: string) => void;
	className?: string;
};

/** Keep typing immediate while the route catches up with the field's value. */
export function SearchQueryField({ value, onChange, className }: Props) {
	const [text, setText] = useState(value);
	// Synchronise navigation from outside the input, such as browser Back or a saved search link.
	useEffect(() => setText(value), [value]);
	return (
		<SearchField
			aria-label="Search notes and books"
			placeholder="Search notes and books"
			autoFocus
			className={className}
			value={text}
			onChange={(event) => {
				setText(event.target.value);
				onChange(event.target.value);
			}}
		/>
	);
}
