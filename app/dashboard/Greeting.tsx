'use client'

import { useState } from 'react'
import { useToday } from './clientState'
import { quotes } from './quotes'

// A different nudge each day of the month, wrapping if there are fewer quotes than days.
const dailyQuoteIndex = () => (new Date().getDate() - 1) % quotes.length

export default function Greeting({ fullName }: { fullName: string }) {
    const today = useToday()
    const [quoteIndex, setQuoteIndex] = useState(dailyQuoteIndex)

    return (
        <div className="fade-up">
            <p className="h-4 text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                {today?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Welcome, {fullName}!</h1>
            <button
                onClick={() => setQuoteIndex((i) => (i + 1) % quotes.length)}
                // Server and browser can disagree on the date near midnight; the client value wins.
                suppressHydrationWarning
                title="Another one"
                className="mt-2 text-left text-sm text-zinc-500 transition-colors hover:text-zinc-300"
            >
                {quotes[quoteIndex]}
            </button>
        </div>
    )
}
