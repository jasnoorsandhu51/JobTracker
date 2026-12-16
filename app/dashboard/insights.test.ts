import { describe, expect, it } from 'vitest'
import { appliedThisWeek, countByStatus, currentStreak, dailyCounts, fromISODate, pipeline, toISODate } from './insights'

// Tuesday, 15 December 2026, local time.
const today = new Date(2026, 11, 15, 21, 30)
const app = (applied_at: string, status = 'Applied') => ({ applied_at, status })

describe('toISODate / fromISODate', () => {
    it('round-trips a local date', () => {
        expect(toISODate(today)).toBe('2026-12-15')
        expect(toISODate(fromISODate('2026-01-05'))).toBe('2026-01-05')
    })
})

describe('dailyCounts', () => {
    it('buckets the last 7 days, oldest first, including empty days', () => {
        const days = dailyCounts([app('2026-12-15'), app('2026-12-15'), app('2026-12-09'), app('2026-12-08')], today)
        expect(days.map((d) => d.date)).toEqual([
            '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15',
        ])
        expect(days.map((d) => d.count)).toEqual([1, 0, 0, 0, 0, 0, 2])
    })

    it('crosses month and year boundaries', () => {
        const days = dailyCounts([app('2025-12-31'), app('2026-01-01')], new Date(2026, 0, 2), 3)
        expect(days).toEqual([
            { date: '2025-12-31', count: 1 },
            { date: '2026-01-01', count: 1 },
            { date: '2026-01-02', count: 0 },
        ])
    })
})

describe('appliedThisWeek', () => {
    it('counts today and the six days before, ignoring older and future dates', () => {
        const apps = [app('2026-12-15'), app('2026-12-09'), app('2026-12-08'), app('2026-12-16'), app('')]
        expect(appliedThisWeek(apps, today)).toBe(2)
    })
})

describe('currentStreak', () => {
    it('counts consecutive days ending today', () => {
        expect(currentStreak([app('2026-12-15'), app('2026-12-14'), app('2026-12-13'), app('2026-12-11')], today)).toBe(3)
    })

    it('keeps a streak alive when the last application was yesterday', () => {
        expect(currentStreak([app('2026-12-14'), app('2026-12-13')], today)).toBe(2)
    })

    it('is zero once a full day is missed', () => {
        expect(currentStreak([app('2026-12-13'), app('2026-12-12')], today)).toBe(0)
        expect(currentStreak([], today)).toBe(0)
    })
})

describe('countByStatus and pipeline', () => {
    const apps = [
        app('2026-12-01', 'Applied'),
        app('2026-12-01', 'Applied'),
        app('2026-12-02', 'Interview'),
        app('2026-12-03', 'Offer'),
        app('2026-12-04', 'Rejected'),
        app('2026-12-04', 'Ghosted'),
    ]

    it('counts known statuses and ignores unknown ones', () => {
        expect(countByStatus(apps)).toEqual({ Applied: 2, Interview: 1, Offer: 1, Rejected: 1 })
    })

    it('counts offers as interviews and computes the response rate', () => {
        expect(pipeline(apps)).toEqual({ sent: 6, interviews: 2, offers: 1, heardBack: 3, responseRate: 0.5 })
    })

    it('has a zero response rate with no applications', () => {
        expect(pipeline([]).responseRate).toBe(0)
    })
})
