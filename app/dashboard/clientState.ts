'use client'

import { useSyncExternalStore } from 'react'
import { fromISODate, toISODate } from './insights'

// Browser-only values, read without a hydration mismatch: the server render
// and the first client render get the fallback, then the real value.

const noopSubscribe = () => () => {}

/** Today's date in the user's time zone, or null during the server render. */
export function useToday(): Date | null {
    const iso = useSyncExternalStore(noopSubscribe, () => toISODate(new Date()), () => null)
    return iso ? fromISODate(iso) : null
}

export type Goals = { apply: number; interview: number; offer: number }

export const DEFAULT_GOALS: Goals = { apply: 10, interview: 3, offer: 1 }
const GOALS_KEY = 'jobtracker:goals'
const GOALS_EVENT = 'jobtracker:goals'

let cached: { raw: string | null; goals: Goals } | null = null

function readGoals(): Goals {
    const raw = window.localStorage.getItem(GOALS_KEY)
    if (cached?.raw === raw) return cached.goals
    let goals = DEFAULT_GOALS
    try {
        const parsed = raw ? JSON.parse(raw) : null
        if (parsed) {
            goals = {
                apply: clampGoal(parsed.apply, DEFAULT_GOALS.apply),
                interview: clampGoal(parsed.interview, DEFAULT_GOALS.interview),
                offer: clampGoal(parsed.offer, DEFAULT_GOALS.offer),
            }
        }
    } catch {
        // Unreadable value: fall back to the defaults.
    }
    cached = { raw, goals }
    return goals
}

function clampGoal(value: unknown, fallback: number): number {
    const n = Math.round(Number(value))
    return Number.isFinite(n) && n >= 1 ? Math.min(n, 99) : fallback
}

function subscribeGoals(onChange: () => void) {
    window.addEventListener('storage', onChange)
    window.addEventListener(GOALS_EVENT, onChange)
    return () => {
        window.removeEventListener('storage', onChange)
        window.removeEventListener(GOALS_EVENT, onChange)
    }
}

/** Weekly goals, kept in this browser's localStorage. */
export function useGoals(): [Goals, (goals: Goals) => void] {
    const goals = useSyncExternalStore(subscribeGoals, readGoals, () => DEFAULT_GOALS)
    const setGoals = (next: Goals) => {
        window.localStorage.setItem(GOALS_KEY, JSON.stringify(next))
        window.dispatchEvent(new Event(GOALS_EVENT))
    }
    return [goals, setGoals]
}
