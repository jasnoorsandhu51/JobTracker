// Measures how many database writes the debounced auto-save makes, compared
// with saving on every keystroke, by replaying simulated editing sessions
// through the real queue on fake timers.
//
// It also replays the same sessions through the pre-fix logic (one timer per
// row that kept only the last keystroke's patch) and counts the edits that
// never reached the database.
//
// Run `npm run measure:autosave` to print the numbers. In `npm test` it
// runs as a guard on the write reduction.
//
// The typing model is an assumption, not recorded user data:
// - keystrokes ~230ms apart on average (≈52 WPM, the mean in Dhakal et al.,
//   "Observations on Typing from 136 Million Keystrokes", CHI 2018), jittered
// - 4% of keystrokes are followed by a 0.8–3s hesitation
// - 0.4–2.5s to move to the next field, 1–6s to move to the next row
// - text fields: retype the whole value or fix the end of it (backspaces count)
// - status and date: one change event each
// - each write takes 80–400ms to come back

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAutoSaveQueue } from './autoSaveQueue'

type Row = Record<string, string>
type EditEvent = { t: number; id: string; field: string; value: string }

const DEBOUNCE_MS = 1500
const SESSIONS = 500
const SEED = 20261215

// Small deterministic PRNG so the numbers are reproducible.
function mulberry32(seed: number) {
    let a = seed
    return () => {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const COMPANIES = ['Stripe', 'Shopify', 'Datadog', 'Cloudflare', 'Atlassian', 'Duolingo', 'Figma', 'Notion Labs']
const ROLES = ['Software Engineer Intern', 'Frontend Developer', 'Full Stack Engineer', 'New Grad SWE', 'Data Engineer']
const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected']
const CUSTOM = ['Referral from Sam', '120k', 'Remote', 'Recruiter: Priya']

function generateSession(rand: () => number) {
    const between = (lo: number, hi: number) => lo + rand() * (hi - lo)
    const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)]
    const keyGap = () => {
        const base = 230 * Math.exp((rand() - 0.5) * 0.9) // ~140–360ms
        return rand() < 0.04 ? base + between(800, 3000) : base
    }

    const rowCount = 1 + Math.floor(rand() * 4)
    const initial: Record<string, Row> = {}
    const events: EditEvent[] = []
    let t = 0

    for (let r = 0; r < rowCount; r++) {
        const id = `row-${r}`
        const row: Row = {
            company: pick(COMPANIES),
            role: pick(ROLES),
            status: 'Applied',
            applied_at: '2026-11-02',
            custom: '',
        }
        initial[id] = { ...row }
        const fields = ['company', 'role', 'status', 'applied_at', 'custom']
            .filter(() => rand() < 0.5)
        if (fields.length === 0) fields.push(pick(['company', 'role', 'status']))

        for (const field of fields) {
            if (field === 'status' || field === 'applied_at') {
                const value = field === 'status' ? pick(STATUSES.filter(s => s !== row.status)) : '2026-11-0' + (3 + Math.floor(rand() * 6))
                events.push({ t, id, field, value })
                row[field] = value
            } else {
                const target = field === 'company' ? pick(COMPANIES) : field === 'role' ? pick(ROLES) : pick(CUSTOM)
                let current = row[field]
                // Retype from scratch, or trim the end and type the rest.
                const keep = rand() < 0.5 ? 0 : Math.floor(rand() * Math.min(current.length, target.length))
                while (current.length > keep) {
                    current = current.slice(0, -1)
                    events.push({ t, id, field, value: current })
                    t += keyGap()
                }
                current = target.slice(0, keep)
                for (const ch of target.slice(keep)) {
                    current += ch
                    events.push({ t, id, field, value: current })
                    t += keyGap()
                }
                row[field] = current
            }
            t += between(400, 2500)
        }
        t += between(1000, 6000)
    }

    const expected: Record<string, Row> = {}
    for (const e of events) {
        expected[e.id] = { ...(expected[e.id] ?? initial[e.id]), [e.field]: e.value }
    }
    return { initial, events, expected }
}

type Db = Record<string, Row>
type Result = { edits: number; writes: number; lostFields: number; sessionsWithLoss: number }

function makeSave(db: Db, rand: () => number) {
    let writes = 0
    const save = (id: string, patch: Row) => {
        writes++
        const latency = 80 + rand() * 320
        return new Promise<{ error?: string }>((resolve) =>
            setTimeout(() => {
                db[id] = { ...db[id], ...patch }
                resolve({})
            }, latency)
        )
    }
    return { save, writes: () => writes }
}

function countLost(db: Db, expected: Db) {
    let lost = 0
    for (const [id, row] of Object.entries(expected)) {
        for (const [field, value] of Object.entries(row)) {
            if (db[id][field] !== value) lost++
        }
    }
    return lost
}

async function replay(events: EditEvent[], enqueue: (e: EditEvent) => void) {
    let now = 0
    for (const e of events) {
        await vi.advanceTimersByTimeAsync(e.t - now)
        now = e.t
        enqueue(e)
    }
    await vi.advanceTimersByTimeAsync(60_000)
}

async function measure(debounceMs: number): Promise<{ fixed: Result; legacy: Result }> {
    const rand = mulberry32(SEED)
    const fixed: Result = { edits: 0, writes: 0, lostFields: 0, sessionsWithLoss: 0 }
    const legacy: Result = { edits: 0, writes: 0, lostFields: 0, sessionsWithLoss: 0 }

    for (let s = 0; s < SESSIONS; s++) {
        const { initial, events, expected } = generateSession(rand)

        // The fixed queue, exactly as the table uses it.
        {
            const db: Db = structuredClone(initial)
            const { save, writes } = makeSave(db, mulberry32(SEED + s))
            const queue = createAutoSaveQueue<Row>({ save, delayMs: debounceMs })
            await replay(events, (e) => queue.enqueue(e.id, { [e.field]: e.value }))
            const lost = countLost(db, expected)
            fixed.edits += events.length
            fixed.writes += writes()
            fixed.lostFields += lost
            if (lost) fixed.sessionsWithLoss++
        }

        // The pre-fix debouncedSave: one timer per row, last keystroke's patch only.
        {
            const db: Db = structuredClone(initial)
            const { save, writes } = makeSave(db, mulberry32(SEED + s))
            const timers: Record<string, ReturnType<typeof setTimeout>> = {}
            await replay(events, (e) => {
                if (timers[e.id]) clearTimeout(timers[e.id])
                const updates = { [e.field]: e.value }
                timers[e.id] = setTimeout(() => { void save(e.id, updates) }, debounceMs)
            })
            const lost = countLost(db, expected)
            legacy.edits += events.length
            legacy.writes += writes()
            legacy.lostFields += lost
            if (lost) legacy.sessionsWithLoss++
        }
    }
    return { fixed, legacy }
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    vi.useRealTimers()
})

describe('auto-save write reduction (simulated sessions)', () => {
    it(`cuts writes vs. saving every keystroke, and loses no edits (${DEBOUNCE_MS}ms debounce)`, async () => {
        const { fixed, legacy } = await measure(DEBOUNCE_MS)
        const reduction = 1 - fixed.writes / fixed.edits

        if (process.env.MEASURE) {
            console.log(
                [
                    `\nAuto-save over ${SESSIONS} simulated sessions (seed ${SEED}, ${DEBOUNCE_MS}ms debounce)`,
                    `  edit events (one write each without debounce): ${fixed.edits}`,
                    `  writes with the debounced queue:              ${fixed.writes}`,
                    `  write reduction:                              ${pct(reduction)}`,
                    `  edits lost by the queue:                      ${fixed.lostFields}`,
                    ``,
                    `  pre-fix logic, same sessions:`,
                    `    writes:                                     ${legacy.writes}`,
                    `    fields that never reached the database:     ${legacy.lostFields}`,
                    `    sessions that lost at least one edit:       ${legacy.sessionsWithLoss}/${SESSIONS} (${pct(legacy.sessionsWithLoss / SESSIONS)})`,
                ].join('\n')
            )
        }

        expect(fixed.lostFields).toBe(0)
        expect(reduction).toBeGreaterThan(0.85)
        // The old logic did lose data on these sessions; if this ever reads 0,
        // the simulation stopped exercising the bug.
        expect(legacy.lostFields).toBeGreaterThan(0)
    }, 60_000)

    it.runIf(process.env.MEASURE)('reports the reduction at other debounce delays', async () => {
        const rows: string[] = []
        for (const delay of [300, 500, 1000, 1500, 2000]) {
            const { fixed } = await measure(delay)
            rows.push(`  ${String(delay).padStart(4)}ms: ${fixed.writes} writes / ${fixed.edits} edits → ${pct(1 - fixed.writes / fixed.edits)} fewer`)
        }
        console.log(['\nWrite reduction by debounce delay:', ...rows].join('\n'))
    }, 120_000)
})
