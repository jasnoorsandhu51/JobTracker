import Link from 'next/link'
import AuthShell, { StatusIcon, primaryButtonClass, secondaryButtonClass } from '@/app/components/AuthShell'

export default async function ErrorPage({
    searchParams,
}: {
    searchParams: Promise<{ message?: string }>
}) {
    const { message } = await searchParams
    const errorMessage = message || 'Unable to authenticate. Please check your credentials.'

    return (
        <AuthShell
            title="Authentication Error"
            subtitle={errorMessage}
            icon={
                <StatusIcon color="var(--color-apply)">
                    <svg aria-hidden className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v3.75m0 3.75h.008M10.34 3.94L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.66 3.94a2 2 0 00-3.32 0z" />
                    </svg>
                </StatusIcon>
            }
        >
            <div className="flex flex-col gap-2.5">
                <Link href="/login" className={primaryButtonClass}>
                    Back to sign in
                </Link>
                <Link href="/signup" className={secondaryButtonClass}>
                    Create an account instead
                </Link>
            </div>
        </AuthShell>
    )
}
