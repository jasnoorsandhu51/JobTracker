import Link from 'next/link'
import AuthShell, { StatusIcon, primaryButtonClass } from '@/app/components/AuthShell'

export default function ConfirmEmailPage() {
    return (
        <AuthShell
            title="Check your email"
            subtitle="We sent you a confirmation link. Click it to activate your account, then sign in."
            icon={
                <StatusIcon color="var(--color-offer)">
                    <svg aria-hidden className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                </StatusIcon>
            }
        >
            <Link href="/login" className={primaryButtonClass}>
                Go to sign in
            </Link>
        </AuthShell>
    )
}
