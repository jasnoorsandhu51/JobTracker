import type { CSSProperties, ReactNode } from 'react'

const TRACK = 'rgba(255,255,255,0.08)'
/** Goals above this are drawn as one smooth arc: the ticks would be too thin to read. */
const MAX_TICKS = 24

function point(center: number, r: number, deg: number) {
    const rad = (deg * Math.PI) / 180
    return `${(center + r * Math.sin(rad)).toFixed(3)} ${(center - r * Math.cos(rad)).toFixed(3)}`
}

/** An arc from `from` to `to` degrees, clockwise, 0 at twelve o'clock. */
function arc(center: number, r: number, from: number, to: number) {
    const large = to - from > 180 ? 1 : 0
    return `M ${point(center, r, from)} A ${r} ${r} 0 ${large} 1 ${point(center, r, to)}`
}

type TickRingProps = {
    /** One entry per tick, clockwise from the top: a color, or null for an empty tick. */
    ticks: (string | null)[]
    size: number
    stroke: number
    /** Space between ticks, in px. */
    gap?: number
    /** Ticks pop in one after another on first paint. */
    animate?: boolean
    className?: string
}

/** A ring cut into ticks. Returns null when the ticks would be too thin to draw. */
export function TickRing({ ticks, size, stroke, gap = 3, animate = false, className }: TickRingProps) {
    const center = size / 2
    const r = center - stroke / 2
    const step = 360 / ticks.length
    // Round caps reach stroke/2 past each end, so leave room for them in the gap.
    const gapDeg = (((gap + stroke) / r) * 180) / Math.PI
    if (step - gapDeg < 1.5) return null

    return (
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className={`max-w-full ${className ?? ''}`} aria-hidden>
            {ticks.map((color, i) => (
                <path
                    key={i}
                    d={arc(center, r, i * step + gapDeg / 2, (i + 1) * step - gapDeg / 2)}
                    fill="none"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    className={animate && color ? 'dial-tick-pop' : 'dial-tick'}
                    style={{ stroke: color ?? TRACK, '--tick-delay': `${0.2 + i * 0.05}s`, transitionDelay: `${i * 30}ms` } as CSSProperties}
                />
            ))}
        </svg>
    )
}

type GoalDialProps = {
    value: number
    goal: number
    color: string
    size?: number
    stroke?: number
    animate?: boolean
    /** Accessible description; without one the dial is decorative. */
    label?: string
    /** Shown in the middle of the dial. */
    children?: ReactNode
    className?: string
}

/**
 * Progress toward a goal: one tick per unit, so each application fills a
 * tick. Large goals fall back to a single arc.
 */
export default function GoalDial({ value, goal, color, size = 120, stroke = 9, animate = false, label, children, className = '' }: GoalDialProps) {
    const safeGoal = Math.max(1, Math.round(goal))
    const filled = Math.max(0, Math.min(value, safeGoal))
    const ticks = safeGoal <= MAX_TICKS
        ? Array.from({ length: safeGoal }, (_, i) => (i < filled ? color : null))
        : null
    const tickRing = ticks && <TickRing ticks={ticks} size={size} stroke={stroke} animate={animate} className="size-full" />

    return (
        <div
            // Shrinks to fit a narrow column; the SVG scales with it.
            className={`relative aspect-square ${className}`}
            style={{ width: size, maxWidth: '100%' }}
            role={label ? 'img' : undefined}
            aria-label={label}
        >
            {tickRing ?? <SmoothArc fraction={filled / safeGoal} color={color} size={size} stroke={stroke} />}
            {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
        </div>
    )
}

function SmoothArc({ fraction, color, size, stroke }: { fraction: number; color: string; size: number; stroke: number }) {
    const center = size / 2
    const r = center - stroke / 2
    const circumference = 2 * Math.PI * r
    return (
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="size-full" aria-hidden>
            <circle cx={center} cy={center} r={r} fill="none" strokeWidth={stroke} style={{ stroke: TRACK }} />
            <circle
                cx={center}
                cy={center}
                r={r}
                fill="none"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - fraction)}
                transform={`rotate(-90 ${center} ${center})`}
                opacity={fraction > 0 ? 1 : 0}
                className="dial-arc"
                style={{ stroke: color }}
            />
        </svg>
    )
}
