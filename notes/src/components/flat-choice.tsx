import { cn } from "@passui/react/cn";

/**
 * A small choice between a few options: flat text buttons, the chosen one on a solid fill.
 * No glass, no blur, no shadow, so it reads the same on paper, in a pane and in a row.
 */
export function FlatChoice<T extends string>({
	label,
	value,
	options,
	onChange,
	className,
}: {
	label: string;
	value: T;
	options: ReadonlyArray<{ value: T; label: string }>;
	onChange: (value: T) => void;
	className?: string;
}) {
	return (
		<fieldset
			aria-label={label}
			className={cn("m-0 flex items-center gap-0.5 border-0 p-0", className)}
		>
			{options.map((option) => (
				<button
					key={option.value}
					type="button"
					aria-pressed={value === option.value}
					onClick={() => onChange(option.value)}
					className={cn(
						"rounded-lg px-2.5 py-1 text-footnote text-label-secondary transition-colors hover:text-label",
						value === option.value && "bg-accent-soft font-semibold text-label",
					)}
				>
					{option.label}
				</button>
			))}
		</fieldset>
	);
}
