import Logo from './Logo'

export const labelClass = 'block text-sm font-medium text-zinc-300'
export const inputClass =
    'mt-1.5 block h-11 w-full rounded-xl bg-white/4 px-3.5 text-sm text-white outline-none ring-1 ring-white/10 transition-shadow placeholder:text-zinc-600 focus:ring-2 focus:ring-white/30'
export const primaryButtonClass =
    'flex h-11 w-full items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60'
export const secondaryButtonClass =
    'flex h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-medium text-zinc-300 ring-1 ring-white/10 transition-colors hover:bg-white/4 hover:text-white'

type Props = {
    title: string
    subtitle?: string
    icon?: React.ReactNode
    footer?: React.ReactNode
    children: React.ReactNode
}

/** Centered card used by sign in, sign up and the auth status pages. */
export default function AuthShell({ title, subtitle, icon, footer, children }: Props) {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-12">
            <Glow />
            <Logo className="relative mb-8" />
            <div className="fade-up relative w-full max-w-[400px] rounded-3xl border border-white/8 bg-zinc-900/60 p-8 shadow-2xl shadow-black/40 backdrop-blur-xl">
                {icon && <div className="mb-5">{icon}</div>}
                <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
                {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{subtitle}</p>}
                <div className="mt-7">{children}</div>
            </div>
            {footer && <div className="relative mt-6 text-sm text-zinc-500">{footer}</div>}
        </div>
    )
}

export function Glow() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[480px]">
            <div className="absolute left-1/2 top-[-220px] h-[440px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(157,123,255,0.16),transparent)]" />
            <div className="absolute left-[30%] top-[-160px] h-[320px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(62,224,161,0.09),transparent)]" />
            <div className="absolute right-[24%] top-[-140px] h-[300px] w-[400px] rounded-full bg-[radial-gradient(closest-side,rgba(255,181,71,0.07),transparent)]" />
        </div>
    )
}

export function StatusIcon({ children, color }: { children: React.ReactNode; color: string }) {
    return (
        <div className="grid size-12 place-items-center rounded-2xl ring-1 ring-inset" style={{ background: `color-mix(in srgb, ${color} 12%, transparent)`, color, ['--tw-ring-color' as string]: `color-mix(in srgb, ${color} 30%, transparent)` }}>
            {children}
        </div>
    )
}
