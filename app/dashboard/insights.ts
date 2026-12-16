// Pure metrics behind the activity rings and stats. Dates are the
// YYYY-MM-DD strings stored in applied_at, compared in the user's local time.

export type DatedApplication = { status: string; applied_at: string }

export function toISODate(date: Date): string {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

export function fromISODate(iso: string): Date {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(y, m - 1, d)
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function countByDate(apps: DatedApplication[]): Map<string, number> {
    const counts = new Map<string, number>()
    for (const app of apps) {
        if (!app.applied_at) continue
        const date = app.applied_at.slice(0, 10)
        counts.set(date, (counts.get(date) ?? 0) + 1)
    }
    return counts
}

/** Applications per day for the `days` days ending today, oldest first. */
export function dailyCounts(apps: DatedApplication[], today: Date, days = 7): { date: string; count: number }[] {
    const counts = countByDate(apps)
    return Array.from({ length: days }, (_, i) => {
        const date = toISODate(addDays(today, i - (days - 1)))
        return { date, count: counts.get(date) ?? 0 }
    })
}

/** Applications dated within the last 7 days, today included. */
export function appliedThisWeek(apps: DatedApplication[], today: Date): number {
    return dailyCounts(apps, today, 7).reduce((sum, day) => sum + day.count, 0)
}

/**
 * Consecutive days with at least one application. A streak that reached
 * yesterday is still alive today: it only breaks once a whole day is missed.
 */
export function currentStreak(apps: DatedApplication[], today: Date): number {
    const counts = countByDate(apps)
    let day = counts.has(toISODate(today)) ? today : addDays(today, -1)
    let streak = 0
    while (counts.has(toISODate(day))) {
        streak++
        day = addDays(day, -1)
    }
    return streak
}

export type StatusCounts = { Applied: number; Interview: number; Offer: number; Rejected: number }

export function countByStatus(apps: DatedApplication[]): StatusCounts {
    const counts: StatusCounts = { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 }
    for (const app of apps) {
        if (app.status in counts) counts[app.status as keyof StatusCounts]++
    }
    return counts
}

/**
 * Where the search stands. An offer means the interview happened, so it
 * counts toward interviews too. Response rate is the share that heard back.
 */
export function pipeline(apps: DatedApplication[]) {
    const counts = countByStatus(apps)
    const sent = apps.length
    const heardBack = counts.Interview + counts.Offer + counts.Rejected
    return {
        sent,
        interviews: counts.Interview + counts.Offer,
        offers: counts.Offer,
        heardBack,
        responseRate: sent > 0 ? heardBack / sent : 0,
    }
}
