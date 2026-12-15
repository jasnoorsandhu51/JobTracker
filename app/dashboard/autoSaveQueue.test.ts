import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAutoSaveQueue, type AutoSaveStatus } from './autoSaveQueue'

type Patch = {
    company?: string
    role?: string
    status?: string
    custom_fields?: Record<string, string>
}

const DELAY = 1500

// A save function whose calls resolve only when the test says so, so a test
// can hold a write "in flight" and do things meanwhile.
function controllableSave() {
    const calls: { id: string; patch: Patch; resolve: (r?: { error?: string }) => void }[] = []
    const save = vi.fn(
        (id: string, patch: Patch) =>
            new Promise<{ error?: string } | void>((resolve) => {
                calls.push({ id, patch, resolve })
            })
    )
    return { save, calls }
}

// Lets the promise chain inside the queue run after a write resolves.
const settle = () => vi.advanceTimersByTimeAsync(0)

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
})

describe('createAutoSaveQueue', () => {
    it('waits for the debounce delay, then writes once', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'A' })
        queue.enqueue('row-1', { company: 'Ac' })
        queue.enqueue('row-1', { company: 'Acme' })

        await vi.advanceTimersByTimeAsync(DELAY - 1)
        expect(save).not.toHaveBeenCalled()

        await vi.advanceTimersByTimeAsync(1)
        expect(save).toHaveBeenCalledTimes(1)
        expect(save).toHaveBeenCalledWith('row-1', { company: 'Acme' })
    })

    it('restarts the delay on every edit', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'A' })
        await vi.advanceTimersByTimeAsync(DELAY - 100)
        queue.enqueue('row-1', { company: 'Ac' })
        await vi.advanceTimersByTimeAsync(DELAY - 100)
        expect(save).not.toHaveBeenCalled()

        await vi.advanceTimersByTimeAsync(100)
        expect(save).toHaveBeenCalledTimes(1)
    })

    // Regression: the old per-row timer kept only the patch from the last
    // keystroke, so editing Company and then Position within 1.5s saved only
    // Position and silently lost the Company edit.
    it('keeps every field edited on a row within one debounce window', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        await vi.advanceTimersByTimeAsync(400)
        queue.enqueue('row-1', { role: 'Engineer' })
        await vi.advanceTimersByTimeAsync(400)
        queue.enqueue('row-1', { status: 'Interview' })

        await vi.advanceTimersByTimeAsync(DELAY)
        expect(save).toHaveBeenCalledTimes(1)
        expect(save).toHaveBeenCalledWith('row-1', {
            company: 'Acme',
            role: 'Engineer',
            status: 'Interview',
        })
    })

    it('debounces rows independently', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        await vi.advanceTimersByTimeAsync(1000)
        queue.enqueue('row-2', { company: 'Globex' })

        await vi.advanceTimersByTimeAsync(500)
        expect(save).toHaveBeenCalledTimes(1)
        expect(save).toHaveBeenLastCalledWith('row-1', { company: 'Acme' })

        await vi.advanceTimersByTimeAsync(1000)
        expect(save).toHaveBeenCalledTimes(2)
        expect(save).toHaveBeenLastCalledWith('row-2', { company: 'Globex' })
    })

    // Regression for the race: a slow write must not overlap a newer write for
    // the same row, or the older value can reach the database last.
    it('does not start a write while an earlier write for the row is in flight', async () => {
        const { save, calls } = controllableSave()
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        await vi.advanceTimersByTimeAsync(DELAY)
        expect(calls).toHaveLength(1) // first write in flight

        queue.enqueue('row-1', { company: 'Acme Corp' })
        queue.enqueue('row-1', { role: 'Engineer' })
        await vi.advanceTimersByTimeAsync(DELAY * 3)
        expect(calls).toHaveLength(1) // second write held back

        calls[0].resolve({})
        await settle()
        expect(calls).toHaveLength(2)
        expect(calls[1].patch).toEqual({ company: 'Acme Corp', role: 'Engineer' })

        calls[1].resolve({})
        await settle()
        expect(queue.hasPending()).toBe(false)
    })

    it('coalesces edits made during an in-flight write into one follow-up write', async () => {
        const { save, calls } = controllableSave()
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'A' })
        await vi.advanceTimersByTimeAsync(DELAY)

        // Two separate debounce windows elapse while the first write hangs.
        queue.enqueue('row-1', { company: 'Ac' })
        await vi.advanceTimersByTimeAsync(DELAY)
        queue.enqueue('row-1', { company: 'Acme' })
        await vi.advanceTimersByTimeAsync(DELAY)

        calls[0].resolve({})
        await settle()
        // Both queued flushes ran, but only one had anything left to write.
        expect(calls).toHaveLength(2)
        expect(calls[1].patch).toEqual({ company: 'Acme' })
        calls[1].resolve({})
        await settle()
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('keeps a failed write and retries it, merged under newer edits', async () => {
        const { save, calls } = controllableSave()
        const onError = vi.fn()
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY, onError })

        queue.enqueue('row-1', { company: 'Acme', role: 'Engineer' })
        await vi.advanceTimersByTimeAsync(DELAY)
        queue.enqueue('row-1', { role: 'Senior Engineer' }) // typed while in flight

        calls[0].resolve({ error: 'network down' })
        await settle()
        expect(onError).toHaveBeenCalledWith('row-1', 'network down')

        // The pending timer from the newer edit fires and retries everything.
        await vi.advanceTimersByTimeAsync(DELAY)
        expect(calls).toHaveLength(2)
        expect(calls[1].patch).toEqual({ company: 'Acme', role: 'Senior Engineer' })
        calls[1].resolve({})
        await settle()
        expect(queue.hasPending()).toBe(false)
        expect(queue.stats()).toEqual({ edits: 2, writes: 2, failedWrites: 1 })
    })

    it('treats a thrown save as a failed write', async () => {
        const save = vi.fn(async () => {
            throw new Error('boom')
        })
        const onError = vi.fn()
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY, onError })

        queue.enqueue('row-1', { company: 'Acme' })
        await vi.advanceTimersByTimeAsync(DELAY)

        expect(onError).toHaveBeenCalledWith('row-1', 'boom')
        expect(queue.pending().get('row-1')).toEqual({ company: 'Acme' })
    })

    it('flushAll writes every row now, without waiting for the delay', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        queue.enqueue('row-2', { company: 'Globex' })
        await queue.flushAll()

        expect(save).toHaveBeenCalledTimes(2)
        expect(queue.hasPending()).toBe(false)

        // The cleared timers must not fire a second write later.
        await vi.advanceTimersByTimeAsync(DELAY * 2)
        expect(save).toHaveBeenCalledTimes(2)
    })

    it('flushAll retries rows whose last write failed', async () => {
        let fail = true
        const save = vi.fn(async () => (fail ? { error: 'offline' } : {}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        await vi.advanceTimersByTimeAsync(DELAY)
        expect(queue.hasPending()).toBe(true)

        fail = false
        await queue.flushAll()
        expect(save).toHaveBeenCalledTimes(2)
        expect(save).toHaveBeenLastCalledWith('row-1', { company: 'Acme' })
        expect(queue.hasPending()).toBe(false)
    })

    it('cancel drops unsent edits for a deleted row', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        queue.cancel('row-1')
        await vi.advanceTimersByTimeAsync(DELAY * 2)

        expect(save).not.toHaveBeenCalled()
        expect(queue.hasPending()).toBe(false)
    })

    it('replaces nested objects whole, so a full custom_fields object wins', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        // The table sends the row's complete custom_fields on every edit,
        // because the database column is replaced, not merged.
        queue.enqueue('row-1', { custom_fields: { referral: 'Sam', salary: '' } })
        queue.enqueue('row-1', { custom_fields: { referral: 'Sam', salary: '120k' } })
        await vi.advanceTimersByTimeAsync(DELAY)

        expect(save).toHaveBeenCalledWith('row-1', {
            custom_fields: { referral: 'Sam', salary: '120k' },
        })
    })

    it('reports saving, then saved, then error', async () => {
        const statuses: AutoSaveStatus[] = []
        let fail = false
        const save = vi.fn(async () => (fail ? { error: 'x' } : {}))
        const queue = createAutoSaveQueue<Patch>({
            save,
            delayMs: DELAY,
            onStatusChange: (s) => statuses.push(s),
        })

        queue.enqueue('row-1', { company: 'Acme' })
        queue.enqueue('row-1', { company: 'Acme!' })
        await vi.advanceTimersByTimeAsync(DELAY)
        expect(statuses).toEqual(['saving', 'saved'])

        fail = true
        queue.enqueue('row-1', { company: 'Acme?' })
        await vi.advanceTimersByTimeAsync(DELAY)
        expect(statuses).toEqual(['saving', 'saved', 'saving', 'error'])
    })

    it('counts edits and writes', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        for (const prefix of ['A', 'Ac', 'Acm', 'Acme']) {
            queue.enqueue('row-1', { company: prefix })
            await vi.advanceTimersByTimeAsync(150)
        }
        await vi.advanceTimersByTimeAsync(DELAY)

        expect(queue.stats()).toEqual({ edits: 4, writes: 1, failedWrites: 0 })
    })

    it('dispose stops pending timers without writing', async () => {
        const save = vi.fn(async () => ({}))
        const queue = createAutoSaveQueue<Patch>({ save, delayMs: DELAY })

        queue.enqueue('row-1', { company: 'Acme' })
        queue.dispose()
        await vi.advanceTimersByTimeAsync(DELAY * 2)

        expect(save).not.toHaveBeenCalled()
    })
})
