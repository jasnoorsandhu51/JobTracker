import { login } from './actions'
import Link from 'next/link'
import AuthShell, { inputClass, labelClass, primaryButtonClass } from '@/app/components/AuthShell'

export default function LoginPage() {
    return (
        <AuthShell
            title="Welcome back"
            subtitle="Sign in to pick up where you left off."
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link href="/signup" className="font-medium text-white hover:underline">
                        Sign up
                    </Link>
                </>
            }
        >
            <form className="space-y-5">
                <div>
                    <label htmlFor="email" className={labelClass}>Email</label>
                    <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} placeholder="you@example.com" />
                </div>
                <div>
                    <label htmlFor="password" className={labelClass}>Password</label>
                    <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} placeholder="••••••••" />
                </div>
                <button formAction={login} className={`${primaryButtonClass} mt-2`}>
                    Sign in
                </button>
            </form>
        </AuthShell>
    )
}
