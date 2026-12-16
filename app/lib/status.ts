// One color per stage, shared by the goal dials, status pills and charts.

export const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'] as const
export type Status = (typeof STATUSES)[number]

export const STAGE_COLORS = {
    apply: 'var(--color-apply)',
    interview: 'var(--color-interview)',
    offer: 'var(--color-offer)',
} as const

type StatusStyle = { pill: string; dot: string; color: string }

const STATUS_STYLES: Record<Status, StatusStyle> = {
    Applied: { pill: 'bg-apply/10 text-apply ring-apply/25 hover:bg-apply/15', dot: 'bg-apply', color: STAGE_COLORS.apply },
    Interview: { pill: 'bg-interview/10 text-interview ring-interview/25 hover:bg-interview/15', dot: 'bg-interview', color: STAGE_COLORS.interview },
    Offer: { pill: 'bg-offer/10 text-offer ring-offer/25 hover:bg-offer/15', dot: 'bg-offer', color: STAGE_COLORS.offer },
    // Rejections are part of the process: shown, not shouted.
    Rejected: { pill: 'bg-zinc-500/10 text-zinc-400 ring-zinc-500/25 hover:bg-zinc-500/15', dot: 'bg-zinc-500', color: '#71717a' },
}

export function statusStyle(status: string): StatusStyle {
    return STATUS_STYLES[status as Status] ?? STATUS_STYLES.Rejected
}
