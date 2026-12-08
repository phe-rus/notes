/** Only the mounted editor registers a flusher. Bodies remain owned by the editor. */
export const noteFlushers = new Map<string, () => Promise<unknown>>();
export const noteHeadingInserters = new Map<string, () => void>();
