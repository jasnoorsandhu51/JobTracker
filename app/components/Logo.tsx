import Link from 'next/link'
import ActivityRings from './ActivityRings'
import { RING_COLORS } from '@/app/lib/status'

export function LogoMark({ size = 24 }: { size?: number }) {
    return (
        <ActivityRings
            size={size}
            stroke={size * 0.13}
            gap={size * 0.06}
            rings={[
                { progress: 0.8, color: RING_COLORS.apply },
                { progress: 0.62, color: RING_COLORS.interview },
                { progress: 0.45, color: RING_COLORS.offer },
            ]}
        />
    )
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
