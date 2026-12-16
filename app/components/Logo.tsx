import Link from 'next/link'
import { TickRing } from './GoalDial'
import { STAGE_COLORS } from '@/app/lib/status'

/** The pipeline as one ring: three ticks of applying, two of interviewing, one offer. */
const MARK_TICKS = [
    STAGE_COLORS.apply, STAGE_COLORS.apply, STAGE_COLORS.apply,
    STAGE_COLORS.interview, STAGE_COLORS.interview,
    STAGE_COLORS.offer,
]

export function LogoMark({ size = 24 }: { size?: number }) {
    return <TickRing ticks={MARK_TICKS} size={size} stroke={size * 0.15} gap={size * 0.07} />
}

export default function Logo({ href = '/', className = '' }: { href?: string; className?: string }) {
    return (
        <Link
            href={href}
            className={`inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-white transition-opacity hover:opacity-80 ${className}`}
        >
            <LogoMark />
            JobTracker
        </Link>
    )
}
