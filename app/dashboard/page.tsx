import { createClient } from '@/app/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import Logo from '@/app/components/Logo'
import JobTrackerTable from './JobTrackerTable'
import SignOutButton from './SignOutButton'
import Greeting from './Greeting'

export const metadata: Metadata = { title: 'Dashboard · JobTracker' }

function initials(name: string) {
    const parts = name.split(/[\s@]+/).filter(Boolean)
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 && !name.includes('@') ? parts[1][0] : '')).toUpperCase() || '?'
}

export default async function DashboardPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const fullName: string = user.user_metadata?.full_name || user.email || 'there'

    return (
        <div className="min-h-screen bg-canvas text-zinc-100">
            <header className="sticky top-0 z-40 border-b border-white/6 bg-canvas/80 backdrop-blur-xl">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
                    <Logo href="/dashboard" />
                    <div className="flex items-center gap-2">
                        <div className="hidden items-center gap-2.5 pr-2 sm:flex">
                            <span aria-hidden className="grid size-7 place-items-center rounded-full bg-linear-to-br from-apply via-interview to-offer text-[11px] font-semibold text-black">
                                {initials(fullName)}
                            </span>
                            <span className="max-w-48 truncate text-sm text-zinc-300">{fullName}</span>
                        </div>
                        <SignOutButton />
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl space-y-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
                <Greeting fullName={fullName} />
                <JobTrackerTable />
            </main>
        </div>
    )
}
