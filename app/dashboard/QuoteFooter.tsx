'use client'

import { useState } from 'react'
import { easterEggs } from './JobTrackerTable'

// Pick a quote based on the day of the month, wrapping if there are fewer quotes than days.
function getDailyQuoteIndex() {
    return (new Date().getDate() - 1) % easterEggs.length
}

export default function QuoteFooter() {
    // Lazy initializer computes the daily quote once, without a setState-in-effect re-render.
    const [currentQuoteIndex, setCurrentQuoteIndex] = useState(getDailyQuoteIndex)

    const handleQuoteClick = () => {
        setCurrentQuoteIndex((prev) => (prev + 1) % easterEggs.length)
    }

    return (
        <div className="fixed bottom-0 left-0 right-0 flex justify-center py-6 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none z-10">
            <button
                onClick={handleQuoteClick}
                // Server and browser can disagree on the date near midnight; the client value wins.
                suppressHydrationWarning
                className="text-sm text-gray-500 hover:text-purple-400 transition-colors cursor-pointer max-w-2xl text-center px-4 pointer-events-auto"
            >
                {easterEggs[currentQuoteIndex]}
            </button>
        </div>
    )
}
