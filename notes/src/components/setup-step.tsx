import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import type { ReactNode } from "react";

type Props = {
	hero?: ReactNode;
	title: string;
	subtitle?: string;
	children?: ReactNode;
	primary: {
		label: string;
		onClick: () => void;
		pending?: boolean;
		disabled?: boolean;
	};
	secondary?: { label: string; onClick: () => void };
};

/** Shared setup-step layout: centred content above its actions. */
export function SetupStep({
	hero,
	title,
	subtitle,
	children,
	primary,
	secondary,
}: Props) {
	return (
		<>
			<div className="my-auto flex flex-col items-center gap-6 px-6 py-6 text-center in-data-desktop:shrink-0">
				{hero}
				<div className="flex flex-col gap-2">
					<Text
						as="h1"
						weight="bold"
						className="text-[32px]! leading-[38px]! tracking-tight text-balance"
					>
						{title}
					</Text>
					{subtitle && (
						<Text tone="secondary" className="text-pretty whitespace-normal">
							{subtitle}
						</Text>
					)}
				</div>
				{children}
			</div>
			<div className="flex shrink-0 flex-col gap-1 px-6 pt-2">
				<Button
					variant="accent"
					size="lg"
					className="w-full"
					isPending={primary.pending}
					disabled={primary.disabled}
					onClick={primary.onClick}
				>
					{primary.label}
				</Button>
				<div className="h-11">
					{secondary && (
						<Button
							variant="ghost"
							type="button"
							onClick={secondary.onClick}
							className="h-full w-full p-0 font-normal text-body text-accent"
						>
							{secondary.label}
						</Button>
					)}
				</div>
			</div>
		</>
	);
}
