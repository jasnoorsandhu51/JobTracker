// Read through a variable so Next doesn't inline NEXT_PUBLIC_ values at build
// time: the same build (or Docker image) then works with whatever keys the
// server is started with.
function readEnv(name: string): string {
    const env = process.env
    const value = env[name]
    if (!value) throw new Error(`Missing environment variable ${name}`)
    return value
}

export function supabaseUrl(): string {
    return readEnv('NEXT_PUBLIC_SUPABASE_URL')
}

export function supabaseAnonKey(): string {
    return readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
}
