'use client'

import { useEffect, useRef, useState } from 'react'
import GoalDial from '@/app/components/GoalDial'
import { STAGE_COLORS } from '@/app/lib/status'
import { useGoals, useToday, type Goals } from './clientState'
import { appliedThisWeek, currentStreak, dailyCounts, fromISODate, pipeline, type DatedApplication } from './insights'

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function Overview({ apps }: { apps: DatedApplication[] }) {
    const today = useToday()
    const [goals, setGoals] = useGoals()

    const thisWeek = today ? appliedThisWeek(apps, today) : 0
    const streak = today ? currentStreak(apps, today) : 0
    const week = today ? dailyCounts(apps, today, 7) : []
    const { interviews, offers, heardBack, sent, responseRate } = pipeline(apps)
    const appliedToday = week.at(-1)?.count ?? 0

    const dials = [
        { key: 'apply', label: 'Apply', caption: 'sent this week', value: thisWeek, goal: goals.apply, color: STAGE_COLORS.apply },
        { key: 'interview', label: 'Interview', caption: 'interviews landed', value: interviews, goal: goals.interview, color: STAGE_COLORS.interview },
        { key: 'offer', label: 'Offer', caption: 'offers received', value: offers, goal: goals.offer, color: STAGE_COLORS.offer },
    ]

    return (
        <section className="grid gap-4 lg:grid-cols-5">
            {/* Goal dials */}
            <div className="rounded-3xl border border-white/6 bg-zinc-900/40 p-6 lg:col-span-3">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-sm font-medium text-zinc-200">Goals</h2>
                        <p className="mt-0.5 text-xs text-zinc-500">Every tick is one step closer to an offer.</p>
                    </div>
                    <GoalsEditor goals={goals} onChange={setGoals} />
                </div>

                <ul className="mt-6 grid grid-cols-3 gap-2 sm:gap-6">
                    {dials.map((d) => (
                        <li key={d.key} className="flex flex-col items-center text-center">
                            <GoalDial
                                value={d.value}
                                goal={d.goal}
                                color={d.color}
                                size={128}
                                stroke={9}
                                label={`${d.label}: ${d.value} of ${d.goal} ${d.caption}`}
                            >
                                <p>
                                    <span className="block text-2xl font-semibold tabular-nums tracking-tight text-white sm:text-3xl">{d.value}</span>
                                    <span className="block text-xs tabular-nums text-zinc-500">of {d.goal}</span>
                                </p>
                            </GoalDial>
                            <p className="mt-3 text-sm font-semibold" style={{ color: d.color }}>{d.label}</p>
                            <p className="text-xs text-zinc-500">{d.caption}</p>
                            <p className="mt-1.5 rounded-full bg-white/4 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-400">
                                {d.value > d.goal ? `${d.value - d.goal} over goal` : d.value === d.goal ? 'Goal met' : `${d.goal - d.value} to go`}
                            </p>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Streak, response rate, last 7 days */}
            <div className="grid grid-cols-2 gap-4 lg:col-span-2">
                <Tile title="Streak">
                    <p className="text-3xl font-semibold tabular-nums tracking-tight text-white">
                        {streak}
                        <span className="ml-1 text-base font-medium text-zinc-500">{streak === 1 ? 'day' : 'days'}</span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                        {appliedToday > 0 ? 'You applied today. Nice.' : streak > 0 ? 'Apply today to keep it going.' : 'Log one today to start a streak.'}
                    </p>
                </Tile>
                <Tile title="Response rate">
                    <p className="text-3xl font-semibold tabular-nums tracking-tight text-white">
                        {Math.round(responseRate * 100)}
                        <span className="ml-0.5 text-base font-medium text-zinc-500">%</span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">{sent > 0 ? `Heard back from ${heardBack} of ${sent}` : 'Waiting on your first reply'}</p>
                </Tile>
                <Tile title="Last 7 days" className="col-span-2" aside={<span className="tabular-nums">{thisWeek} sent</span>}>
                    <WeekBars week={week} />
                </Tile>
            </div>
        </section>
    )
}

function Tile({ title, aside, className = '', children }: { title: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
    return (
        <div className={`flex flex-col justify-between rounded-3xl border border-white/6 bg-zinc-900/40 p-5 ${className}`}>
            <div className="mb-3 flex items-center justify-between text-xs font-medium text-zinc-400">
                <h3>{title}</h3>
                {aside}
            </div>
            {children}
        </div>
    )
}

function WeekBars({ week }: { week: { date: string; count: number }[] }) {
    const max = Math.max(1, ...week.map((d) => d.count))
    const summary = week.map((d) => `${d.date}: ${d.count}`).join(', ')
    const slots = week.length ? week : Array.from({ length: 7 }, (_, i) => ({ date: String(i), count: 0 }))

    return (
        <div role="img" aria-label={`Applications per day. ${summary}`} className="flex h-24 items-end gap-2">
            {slots.map((day, i) => {
                const isToday = i === slots.length - 1
                const letter = week.length ? WEEKDAY_LETTERS[fromISODate(day.date).getDay()] : ''
                return (
                    <div key={day.date} className="flex h-full flex-1 flex-col items-center gap-1.5">
                        <div className="relative flex w-full flex-1 items-end justify-center">
                            <div
                                className="w-full max-w-7 rounded-md transition-[height] duration-700"
                                title={`${day.count} on ${day.date}`}
                                style={{
                                    height: day.count > 0 ? `${Math.max(12, (day.count / max) * 100)}%` : '4px',
                                    background: day.count > 0 ? STAGE_COLORS.apply : 'rgba(255,255,255,0.07)',
                                    opacity: day.count > 0 && !isToday ? 0.75 : 1,
                                }}
                            />
                        </div>
                        <span className={`h-3 text-[10px] font-medium leading-3 ${isToday ? 'text-white' : 'text-zinc-600'}`}>{letter}</span>
                    </div>
                )
            })}
        </div>
    )
}

const GOAL_FIELDS: { key: keyof Goals; label: string; color: string }[] = [
    { key: 'apply', label: 'Applications per week', color: STAGE_COLORS.apply },
    { key: 'interview', label: 'Interviews', color: STAGE_COLORS.interview },
    { key: 'offer', label: 'Offers', color: STAGE_COLORS.offer },
]

function GoalsEditor({ goals, onChange }: { goals: Goals; onChange: (goals: Goals) => void }) {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const onPointerDown = (e: PointerEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false)
        }
        const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
        }
    }, [open])

    const step = (key: keyof Goals, delta: number) => onChange({ ...goals, [key]: Math.min(99, Math.max(1, goals[key] + delta)) })

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 ring-1 ring-white/10 transition-colors hover:bg-white/4 hover:text-white"
            >
                Edit goals
            </button>
            {open && (
                <div className="pop-in absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-white/10 bg-zinc-900 p-2 shadow-2xl shadow-black/60">
                    {GOAL_FIELDS.map((f) => (
                        <div key={f.key} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5">
                            <span className="flex items-center gap-2.5 text-sm text-zinc-300">
                                <span className="size-2 rounded-full" style={{ background: f.color }} />
                                {f.label}
                            </span>
                            <span className="flex items-center gap-1">
                                <StepButton label={`Lower ${f.label.toLowerCase()} goal`} onClick={() => step(f.key, -1)} disabled={goals[f.key] <= 1}>−</StepButton>
                                <span className="w-7 text-center text-sm font-semibold tabular-nums text-white" aria-live="polite">{goals[f.key]}</span>
                                <StepButton label={`Raise ${f.label.toLowerCase()} goal`} onClick={() => step(f.key, 1)} disabled={goals[f.key] >= 99}>+</StepButton>
                            </span>
                        </div>
                    ))}
                    <p className="px-3 pb-1.5 pt-1 text-[11px] text-zinc-500">Goals are saved in this browser.</p>
                </div>
            )}
        </div>
    )
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            className="grid size-7 place-items-center rounded-full bg-white/6 text-sm text-zinc-300 transition-colors hover:bg-white/12 hover:text-white disabled:opacity-30 disabled:hover:bg-white/6"
        >
            {children}
        </button>
    )
}
