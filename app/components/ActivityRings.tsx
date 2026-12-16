import { useId, type CSSProperties } from 'react'

export type Ring = {
    /** 1 = goal met. Values above 1 draw a second lap over the first. */
    progress: number
    color: string
}

type Props = {
    rings: Ring[]
    size?: number
    stroke?: number
    gap?: number
    /** Draw in on first paint. Otherwise rings ease between values as they change. */
    animate?: boolean
    /** Accessible description; without one the rings are decorative. */
    label?: string
    className?: string
}

/** Concentric progress rings, outermost first. Pure SVG, so it renders on the server too. */
export default function ActivityRings({ rings, size = 200, stroke = 22, gap = 4, animate = false, label, className }: Props) {
    const shadowId = `ring-shadow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
    const center = size / 2

    return (
        <svg
            viewBox={`0 0 ${size} ${size}`}
            width={size}
            height={size}
            className={className}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            <defs>
                <filter id={shadowId} x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="0" stdDeviation={stroke * 0.15} floodColor="#000" floodOpacity="0.8" />
                </filter>
            </defs>
            {rings.map((ring, i) => {
                const r = center - stroke / 2 - i * (stroke + gap)
                if (r <= 0) return null
                const circumference = 2 * Math.PI * r
                const progress = Number.isFinite(ring.progress) ? Math.max(0, ring.progress) : 0
                const firstLap = Math.min(progress, 1)
                // The part past the goal, drawn on top with a shadow like a second lap.
                const extraLap = progress > 1 ? progress - Math.floor(progress) || 1 : 0

                const arc = (fraction: number, extra: boolean) => (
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
                        filter={extra ? `url(#${shadowId})` : undefined}
                        opacity={fraction > 0 ? 1 : 0}
                        className={animate ? 'ring-draw' : 'ring-transition'}
                        style={{
                            stroke: ring.color,
                            '--ring-circumference': circumference,
                            '--ring-delay': animate ? `${0.15 + i * 0.12}s` : undefined,
                        } as CSSProperties}
                    />
                )

                return (
                    <g key={i}>
                        <circle cx={center} cy={center} r={r} fill="none" strokeWidth={stroke} style={{ stroke: ring.color }} strokeOpacity={0.16} />
                        {arc(firstLap, false)}
                        {extraLap > 0 && arc(extraLap, true)}
                    </g>
                )
            })}
        </svg>
    )
}
