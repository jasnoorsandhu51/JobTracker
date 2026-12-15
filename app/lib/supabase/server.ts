import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Read through a variable so Next doesn't inline NEXT_PUBLIC_ values at build
// time: the same build (or Docker image) then works with whatever keys the
// server is started with.
function readEnv(name: string): string {
    const env = process.env
    const value = env[name]
    if (!value) throw new Error(`Missing environment variable ${name}`)
    return value
}

export async function createClient() {
    const cookieStore = await cookies()

    return createServerClient(
        readEnv('NEXT_PUBLIC_SUPABASE_URL'),
        readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // This can be ignored if you have middleware refreshing
                        // user sessions.
                    }
                },
            },
        }
    )
}
