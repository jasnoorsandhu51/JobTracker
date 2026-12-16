import { execFileSync } from 'node:child_process'

// E2E tests run against a local Supabase stack (`npx supabase start`), never a
// hosted project: they sign up throwaway users and write rows freely.
// Set E2E_SUPABASE_URL and E2E_SUPABASE_ANON_KEY to choose the stack yourself;
// otherwise they are read from `supabase status`.
export function supabaseTestEnv(): { url: string; anonKey: string } {
    const url = process.env.E2E_SUPABASE_URL
    const anonKey = process.env.E2E_SUPABASE_ANON_KEY
    if (url && anonKey) return { url, anonKey }

    let status: Record<string, string>
    try {
        const out = execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
        })
        status = JSON.parse(out.slice(out.indexOf('{')))
    } catch {
        throw new Error(
            'E2E tests need a local Supabase stack. Start one with `npx supabase start` ' +
                '(Docker required), or set E2E_SUPABASE_URL and E2E_SUPABASE_ANON_KEY.'
        )
    }
    const resolved = { url: status.API_URL, anonKey: status.ANON_KEY ?? status.PUBLISHABLE_KEY }
    if (!resolved.url || !resolved.anonKey) {
        throw new Error(`Could not read API_URL and ANON_KEY from \`supabase status\`: got ${Object.keys(status).join(', ')}`)
    }
    // Cache for the worker processes, which load this config again.
    process.env.E2E_SUPABASE_URL = resolved.url
    process.env.E2E_SUPABASE_ANON_KEY = resolved.anonKey
    return resolved
}
