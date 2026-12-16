import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { supabaseAnonKey, supabaseUrl } from '@/app/lib/supabase/env'

// Refreshes the Supabase session before signed-in pages render. Server
// Components can read cookies but not write them, so without this an expired
// access token would be refreshed on every request but never saved, and the
// user would be signed out once the refresh token rotated.
export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request })

    const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
        cookies: {
            getAll() {
                return request.cookies.getAll()
            },
            setAll(cookiesToSet) {
                // Update the request so the page sees the new tokens, and the
                // response so the browser stores them.
                cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                response = NextResponse.next({ request })
                cookiesToSet.forEach(({ name, value, options }) =>
                    response.cookies.set(name, value, options)
                )
            },
        },
    })

    // Validates the token with Supabase Auth and refreshes it if expired.
    await supabase.auth.getUser()

    return response
}

export const config = {
    // Server actions post to the page's own path, so this covers them too.
    matcher: ['/dashboard/:path*'],
}
