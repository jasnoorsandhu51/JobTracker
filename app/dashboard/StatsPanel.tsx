'use client'

import { useState } from 'react'
import { STAGE_COLORS, STATUSES, statusStyle } from '@/app/lib/status'
import { countByStatus, pipeline, type DatedApplication } from './insights'

const RADIUS = 80
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const SEGMENT_GAP = 5

export default function StatsPanel({ apps }: { apps: DatedApplication[] }) {
    const [hovered, setHovered] = useState<string | null>(null)
    const counts = countByStatus(apps)
    const total = apps.length
    const { sent, interviews, offers } = pipeline(apps)

    // Donut segments, with a small gap between them when there's more than one.
    const present = STATUSES.filter((s) => counts[s] > 0)
    const gap = present.length > 1 ? SEGMENT_GAP : 0
    const lengths = present.map((s) => (counts[s] / total) * CIRCUMFERENCE)
    const segments = present.map((s, i) => ({
        status: s,
        dash: Math.max(0, lengths[i] - gap),
        offset: lengths.slice(0, i).reduce((a, b) => a + b, 0),
    }))

    const hoveredCount = hovered ? counts[hovered as keyof typeof counts] : 0
    const pct = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 100) : 0)

    const funnel = [
        { label: 'Sent', value: sent, note: '', color: STAGE_COLORS.apply },
        { label: 'Reached interview', value: interviews, note: `${pct(interviews, sent)}% of sent`, color: STAGE_COLORS.interview },
        { label: 'Offer received', value: offers, note: `${pct(offers, interviews)}% of interviews`, color: STAGE_COLORS.offer },
    ]

    return (
        <div className="p-6">
            <div className="mb-6">
                <h2 className="text-lg font-semibold tracking-tight text-white">Application Statistics</h2>
                <p className="mt-0.5 text-sm text-zinc-500">Where every application stands right now.</p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                {/* Status breakdown */}
                <div className="rounded-2xl border border-white/6 bg-white/[0.015] p-6">
                    <h3 className="text-sm font-medium text-zinc-300">By status</h3>
                    <div className="mt-4 flex flex-col items-center gap-8 sm:flex-row">
                        <div className="relative size-52 shrink-0">
                            <svg viewBox="0 0 200 200" className="size-full -rotate-90">
                                <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="18" />
                                {segments.map((seg) => (
                                    <circle
                                        key={seg.status}
                                        cx="100"
                                        cy="100"
                                        r={RADIUS}
                                        fill="none"
                                        strokeWidth="18"
                                        strokeDasharray={`${seg.dash} ${CIRCUMFERENCE}`}
                                        strokeDashoffset={-seg.offset}
                                        className="cursor-pointer transition-opacity duration-200"
                                        style={{ stroke: statusStyle(seg.status).color, opacity: hovered && hovered !== seg.status ? 0.25 : 1 }}
                                        onMouseEnter={() => setHovered(seg.status)}
                                        onMouseLeave={() => setHovered(null)}
                                    />
                                ))}
                            </svg>
                            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                                {hovered ? (
                                    <div>
                                        <p className="text-4xl font-semibold tabular-nums tracking-tight text-white">{pct(hoveredCount, total)}%</p>
                                        <p className="text-xs text-zinc-400">{hovered}</p>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="text-4xl font-semibold tabular-nums tracking-tight text-white">{total}</p>
                                        <p className="text-xs text-zinc-400">Total</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Legend. Each entry reads "<status><count>"; the E2E tests rely on that. */}
                        <div className="grid w-full flex-1 gap-1.5">
                            {STATUSES.map((s) => (
                                <div
                                    key={s}
                                    className={`cursor-default rounded-xl px-3 py-2.5 transition-colors ${hovered === s ? 'bg-white/8' : 'hover:bg-white/4'}`}
                                    onMouseEnter={() => setHovered(s)}
                                    onMouseLeave={() => setHovered(null)}
                                >
                                    <span className="flex items-center justify-between gap-3">
                                        <span className="flex items-center gap-2.5 text-sm text-zinc-300">
                                            <span aria-hidden className={`size-2.5 rounded-full ${statusStyle(s).dot}`} />
                                            {s}
                                        </span>
                                        <span className="text-sm font-semibold tabular-nums text-white">{counts[s]}</span>
                                    </span>
                                    <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-white/6">
                                        <span
                                            className="block h-full rounded-full transition-[width] duration-700"
                                            style={{ width: `${pct(counts[s], total)}%`, background: statusStyle(s).color }}
                                        />
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Funnel */}
                <div className="rounded-2xl border border-white/6 bg-white/[0.015] p-6">
                    <h3 className="text-sm font-medium text-zinc-300">Pipeline</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">How applications turn into offers.</p>
                    <ol className="mt-6 space-y-5">
                        {funnel.map((stage) => (
                            <li key={stage.label}>
                                <p className="flex items-baseline justify-between gap-3">
                                    <span className="text-sm text-zinc-300">{stage.label}</span>
                                    <span className="flex items-baseline gap-2">
                                        {stage.note && <span className="text-xs text-zinc-500">{stage.note}</span>}
                                        <span className="text-xl font-semibold tabular-nums text-white">{stage.value}</span>
                                    </span>
                                </p>
                                <span aria-hidden className="mt-2 block h-2.5 overflow-hidden rounded-full bg-white/6">
                                    <span
                                        className="block h-full rounded-full transition-[width] duration-700"
                                        style={{ width: `${pct(stage.value, sent)}%`, background: stage.color }}
                                    />
                                </span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </div>
    )
}
