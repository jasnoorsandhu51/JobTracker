"use client";

import { signup } from './actions'
import Link from 'next/link'
import { useActionState } from 'react'
import AuthShell, { inputClass, labelClass, primaryButtonClass } from '@/app/components/AuthShell'

export default function SignupPage() {
    // On success the server action redirects; on failure it returns the error.
    const [state, formAction, pending] = useActionState(signup, null)
    const error = state?.error

    return (
        <AuthShell
            title="Create your account"
            subtitle="Set a weekly goal and start closing your rings."
            footer={
                <>
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-white hover:underline">
                        Sign in
                    </Link>
                </>
            }
        >
            {error && (
                <div role="alert" className="pop-in mb-5 flex items-start gap-2.5 rounded-xl bg-apply/10 px-3.5 py-3 text-sm text-zinc-200 ring-1 ring-inset ring-apply/25">
                    <svg aria-hidden className="mt-0.5 size-4 shrink-0 text-apply" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p>{error}</p>
                </div>
            )}
            <form className="space-y-5" action={formAction}>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label htmlFor="firstName" className={labelClass}>First name</label>
                        <input id="firstName" name="firstName" type="text" autoComplete="given-name" required className={inputClass} placeholder="Ada" />
                    </div>
                    <div>
                        <label htmlFor="lastName" className={labelClass}>Last name</label>
                        <input id="lastName" name="lastName" type="text" autoComplete="family-name" required className={inputClass} placeholder="Lovelace" />
                    </div>
                </div>
                <div>
                    <label htmlFor="email" className={labelClass}>Email</label>
                    <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} placeholder="you@example.com" />
                </div>
                <div>
                    <label htmlFor="password" className={labelClass}>Password</label>
                    <input id="password" name="password" type="password" autoComplete="new-password" required className={inputClass} placeholder="••••••••" />
                </div>
                <button type="submit" disabled={pending} className={`${primaryButtonClass} mt-2`}>
                    {pending ? 'Creating account…' : 'Create account'}
                </button>
            </form>
        </AuthShell>
    )
}
