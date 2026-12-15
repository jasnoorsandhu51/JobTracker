// Debounced, per-row auto-save queue for the applications table.
//
// Kept free of React so it can be unit tested with fake timers. The table
// enqueues one patch per keystroke; the queue turns those into as few writes
// as possible without losing any of them:
//
// - Patches for the same row are merged while the row waits, so editing two
//   fields within the debounce window sends one write with both fields.
// - Writes for the same row are serialized: a write never starts while an
//   earlier write for that row is still in flight, so they reach the database
//   in the order they were made and an older value cannot land last.
// - A failed write is kept: its patch is merged under any newer edits and sent
//   again on the next flush, instead of being silently dropped.

export type SaveResult = { error?: string } | void
export type SaveFn<P> = (id: string, patch: P) => Promise<SaveResult>

export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export type AutoSaveStats = {
    /** Patches enqueued (one per edit event, e.g. per keystroke). */
    edits: number
    /** Writes actually sent to the save function. */
    writes: number
    /** Writes that came back with an error. */
    failedWrites: number
}

export type AutoSaveQueueOptions<P extends object> = {
    save: SaveFn<P>
    delayMs: number
    onStatusChange?: (status: AutoSaveStatus) => void
    onError?: (id: string, error: string) => void
}

export type AutoSaveQueue<P extends object> = {
    /** Record an edit; it is written after `delayMs` with no further edits to the row. */
    enqueue(id: string, patch: P): void
    /** Write a row's pending edits now. Resolves once they have settled. */
    flush(id: string): Promise<void>
    /** Write every row's pending edits now. Resolves once all have settled. */
    flushAll(): Promise<void>
    /** Drop a row's unsent edits (e.g. the row was deleted). */
    cancel(id: string): void
    /** Edits not yet confirmed written, per row (waiting, or failed). */
    pending(): Map<string, P>
    hasPending(): boolean
    stats(): AutoSaveStats
    /** Stop all timers without writing. */
    dispose(): void
}

export function createAutoSaveQueue<P extends object>(
    options: AutoSaveQueueOptions<P>
): AutoSaveQueue<P> {
    const { save, delayMs, onStatusChange, onError } = options

    const pendingPatches = new Map<string, P>()
    const timers = new Map<string, ReturnType<typeof setTimeout>>()
    // Tail of each row's chain of writes; present while a write is queued or in flight.
    const chains = new Map<string, Promise<void>>()
    const failed = new Set<string>()
    const stats: AutoSaveStats = { edits: 0, writes: 0, failedWrites: 0 }
    let lastStatus: AutoSaveStatus = 'idle'

    function currentStatus(): AutoSaveStatus {
        if (timers.size > 0 || chains.size > 0) return 'saving'
        if (failed.size > 0) return 'error'
        return 'saved'
    }

    function emitStatus() {
        const status = currentStatus()
        if (status === lastStatus) return
        lastStatus = status
        onStatusChange?.(status)
    }

    function clearTimer(id: string) {
        const timer = timers.get(id)
        if (timer !== undefined) {
            clearTimeout(timer)
            timers.delete(id)
        }
    }

    async function writePending(id: string) {
        const patch = pendingPatches.get(id)
        if (!patch) return
        pendingPatches.delete(id)
        failed.delete(id)
        stats.writes++

        let error: string | undefined
        try {
            const result = await save(id, patch)
            error = result?.error
        } catch (err) {
            error = err instanceof Error ? err.message : String(err)
        }

        if (error !== undefined) {
            stats.failedWrites++
            // Keep the failed edits, under anything typed while the write was in flight.
            pendingPatches.set(id, { ...patch, ...pendingPatches.get(id) })
            failed.add(id)
            onError?.(id, error)
        }
    }

    function flush(id: string): Promise<void> {
        clearTimer(id)
        const previous = chains.get(id) ?? Promise.resolve()
        // Chain after the previous write so writes for one row never overlap.
        const next = previous.then(() => writePending(id))
        chains.set(id, next)
        emitStatus()
        return next.finally(() => {
            if (chains.get(id) === next) chains.delete(id)
            emitStatus()
        })
    }

    return {
        enqueue(id, patch) {
            stats.edits++
            pendingPatches.set(id, { ...pendingPatches.get(id), ...patch })
            clearTimer(id)
            timers.set(
                id,
                setTimeout(() => {
                    timers.delete(id)
                    void flush(id)
                }, delayMs)
            )
            emitStatus()
        },

        flush,

        async flushAll() {
            const ids = new Set([...pendingPatches.keys(), ...chains.keys()])
            await Promise.all([...ids].map(flush))
        },

        cancel(id) {
            clearTimer(id)
            pendingPatches.delete(id)
            failed.delete(id)
            emitStatus()
        },

        pending() {
            return new Map(pendingPatches)
        },

        hasPending() {
            return pendingPatches.size > 0 || chains.size > 0
        },

        stats() {
            return { ...stats }
        },

        dispose() {
            for (const timer of timers.values()) clearTimeout(timer)
            timers.clear()
        },
    }
}
