import { Text } from "@passui/react/text";
import type { ReactNode } from "react";

type Props = { children: ReactNode };

export function HomeLabel({ children }: Props) {
	return (
		<Text
			as="p"
			size="footnote"
			weight="semibold"
			tone="secondary"
			className="px-1 pt-2 pb-0"
		>
			{children}
		</Text>
	);
}
