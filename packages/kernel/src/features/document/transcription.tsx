import { createContext, type ReactNode, useContext } from "react";

/**
 * Turns a recording into text, on this device. The Rust core provides it
 * (whisper.cpp, spec 0005 `ai.rs`); until it does there is no provider, and
 * a clip simply does not offer to transcribe. Nothing is ever sent away.
 */
export interface TranscriptionService {
	transcribe(
		src: string,
		onProgress: (status: string) => void,
	): Promise<string>;
}

const TranscriptionContext = createContext<TranscriptionService | null>(null);

export function TranscriptionProvider({
	service,
	children,
}: {
	service: TranscriptionService | null;
	children: ReactNode;
}) {
	return (
		<TranscriptionContext.Provider value={service}>
			{children}
		</TranscriptionContext.Provider>
	);
}

export function useTranscription(): TranscriptionService | null {
	return useContext(TranscriptionContext);
}
