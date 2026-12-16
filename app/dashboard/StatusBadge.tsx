'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { STATUSES, statusStyle } from '@/app/lib/status'

const MENU_HEIGHT = 168

type Props = {
    status: string
    open: boolean
    onOpenChange: (open: boolean) => void
    onChange: (status: string) => void
}

/** A status pill that opens a menu of statuses. The menu is portalled so the table can't clip it. */
export default function StatusBadge({ status, open, onOpenChange, onChange }: Props) {
    const buttonRef = useRef<HTMLButtonElement>(null)
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null)

    useLayoutEffect(() => {
        if (!open || !buttonRef.current) return
        const rect = buttonRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        const openUpward = spaceBelow < MENU_HEIGHT && rect.top > spaceBelow
        // Measured from the DOM after layout, before paint.
        setPosition({ top: openUpward ? rect.top - MENU_HEIGHT - 6 : rect.bottom + 6, left: rect.left })
    }, [open])

    const style = statusStyle(status)
    const close = () => {
        onOpenChange(false)
        buttonRef.current?.focus()
    }

    return (
        <>
            <button
                ref={buttonRef}
                onClick={() => onOpenChange(!open)}
                aria-haspopup="true"
                aria-expanded={open}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors ${style.pill}`}
            >
                <span aria-hidden className={`size-1.5 rounded-full ${style.dot}`} />
                {status}
            </button>
            {open && position && createPortal(
                <>
                    <div className="fixed inset-0 z-[100]" onClick={close} />
                    <div
                        className="pop-in fixed z-[101] w-40 rounded-xl border border-white/10 bg-zinc-900 p-1 shadow-2xl shadow-black/60"
                        style={{ top: position.top, left: position.left }}
                        onKeyDown={(e) => e.key === 'Escape' && close()}
                    >
                        {STATUSES.map((s) => (
                            <button
                                key={s}
                                autoFocus={s === status}
                                aria-pressed={s === status}
                                onClick={() => {
                                    onChange(s)
                                    close()
                                }}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-zinc-300 outline-none transition-colors hover:bg-white/6 hover:text-white focus-visible:bg-white/6"
                            >
                                <span aria-hidden className={`size-2 rounded-full ${statusStyle(s).dot}`} />
                                <span className="flex-1">{s}</span>
                                {s === status && (
                                    <svg aria-hidden className="size-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                )}
                            </button>
                        ))}
                    </div>
                </>,
                document.body
            )}
        </>
    )
}
