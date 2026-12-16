// Read through a variable so Next doesn't inline NEXT_PUBLIC_ values at build
// time: the same build (or Docker image) then works with whatever keys the
// server is started with.
function readEnv(...names: string[]): string {
    const env = process.env
    for (const name of names) {
        const value = env[name]
        if (value) return value
    }
    throw new Error(`Missing environment variable ${names.join(' or ')}`)
}

export function supabaseUrl(): string {
    return readEnv('NEXT_PUBLIC_SUPABASE_URL')
}

// Supabase now calls this the publishable key (sb_publishable_...); older
// projects call it the anon key. Either works.
export function supabaseAnonKey(): string {
    return readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
}
