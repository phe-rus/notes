/** Only the mounted editor registers a flusher. Bodies remain owned by the editor. */
export const noteFlushers = new Map<string, () => Promise<unknown>>();
/** An open page hands out a way to put a sub-note block at its end. */
export const notePageAppenders = new Map<string, (id: string) => void>();
export const noteHeadingInserters = new Map<string, () => void>();
