import { BookIcon } from "@passui/icons/book";
import { MicIcon } from "@passui/icons/mic";
import { PenIcon } from "@passui/icons/pen";
import { ReceiptIcon } from "@passui/icons/receipt";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { SetupStep } from "@/components/setup-step";
import { useIntroductionNavigation } from "@/features/onboarding/introduction";
export const Route = createFileRoute("/_protected/introduction/")({
	component: RouteComponent,
});
function RouteComponent() {
	const { onNext } = useIntroductionNavigation();
	const points = [
		{
			icon: <PenIcon />,
			title: "Write anything",
			text: "Notes, journals, stories, lessons and plans, typed or by hand.",
		},
		{
			icon: <BookIcon />,
			title: "Make books",
			text: "Turn writing into books, or import e-books, comics and audiobooks.",
		},
		{
			icon: <MicIcon />,
			title: "Record and transcribe",
			text: "Speak, and Notables writes it down on this device.",
		},
		{
			icon: <ReceiptIcon />,
			title: "Invoices you can prove",
			text: "Signed receipts and invoices anyone can check.",
		},
	];

	return (
		<SetupStep
			hero={
				<motion.img
					src="/mark.svg"
					alt=""
					initial={{ scale: 0.8, opacity: 0 }}
					animate={{ scale: 1, opacity: 1 }}
					transition={{
						type: "spring",
						stiffness: 300,
						damping: 22,
						delay: 0.08,
					}}
					className="size-24"
				/>
			}
			title="Welcome to Notables"
			subtitle="A calm place for everything you write, kept on your own devices."
			primary={{ label: "Get started", onClick: onNext }}
		>
			<ul className="flex w-full flex-col gap-4 text-start">
				{points.map((point, i) => (
					<motion.li
						key={point.title}
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{
							type: "spring",
							stiffness: 300,
							damping: 30,
							delay: 0.2 + i * 0.07,
						}}
						className="flex items-start gap-4"
					>
						<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent [&_svg]:size-5">
							{point.icon}
						</span>
						<span className="flex flex-col">
							<Text weight="semibold">{point.title}</Text>
							<Text
								tone="secondary"
								size="footnote"
								className="whitespace-normal"
							>
								{point.text}
							</Text>
						</span>
					</motion.li>
				))}
			</ul>
		</SetupStep>
	);
}
