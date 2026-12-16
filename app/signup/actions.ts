'use server'

import { createClient } from '@/app/lib/supabase/server'
import { redirect } from 'next/navigation'

export type SignupState = { error: string } | null

// Used with useActionState, so the form posts to the server even before the
// page's JavaScript has loaded.
export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const firstName = formData.get('firstName') as string
    const lastName = formData.get('lastName') as string

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                first_name: firstName,
                last_name: lastName,
                full_name: `${firstName} ${lastName}`,
            },
        },
    })

    if (error) {
        console.error('Signup error:', error)
        return { error: error.message }
    }

    // With email confirmation enabled, Supabase returns no session until the user verifies.
    redirect(data.session ? '/dashboard' : '/confirm-email')
}
