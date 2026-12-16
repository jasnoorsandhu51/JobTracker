'use server'

import { createClient } from '@/app/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { sanitizeCustomColumns, type CustomColumn } from './tableUtils'

export type ApplicationInput = {
    company: string
    role: string
    status: string
    applied_at: string
    notes: string
    location?: string
    link?: string
    tags?: string[]
    custom_fields?: Record<string, string>
}

export async function signOut() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect('/')
}

export async function loadApplications() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return []

    const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('user_id', user.id)
        .order('applied_at', { ascending: false })

    if (error) {
        console.error('Error loading applications:', error)
        return []
    }

    return data || []
}

export async function createApplication(application: ApplicationInput) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Not authenticated' }

    const { data, error } = await supabase
        .from('applications')
        .insert([{
            ...application,
            user_id: user.id
        }])
        .select()
        .single()

    if (error) {
        console.error('Error creating application:', error)
        return { error: error.message }
    }

    revalidatePath('/dashboard')
    return { data }
}

export async function updateApplication(id: string, updates: Partial<ApplicationInput>) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Not authenticated' }

    const { data, error } = await supabase
        .from('applications')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single()

    if (error) {
        console.error('Error updating application:', error)
        return { error: error.message }
    }

    revalidatePath('/dashboard')
    return { data }
}

export async function deleteApplication(id: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Not authenticated' }

    const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

    if (error) {
        console.error('Error deleting application:', error)
        return { error: error.message }
    }

    revalidatePath('/dashboard')
    return { success: true }
}

/** The user's custom column layout. An empty list if there is none or it can't be read. */
export async function loadCustomColumns(): Promise<CustomColumn[]> {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return []

    const { data, error } = await supabase
        .from('user_settings')
        .select('custom_columns')
        .eq('user_id', user.id)
        .maybeSingle()

    if (error) {
        console.error('Error loading custom columns:', error)
        return []
    }

    return sanitizeCustomColumns(data?.custom_columns)
}

export async function saveCustomColumns(columns: CustomColumn[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Not authenticated' }

    const custom_columns = sanitizeCustomColumns(columns)
    const { error } = await supabase
        .from('user_settings')
        .upsert(
            { user_id: user.id, custom_columns, updated_at: new Date().toISOString() },
            { onConflict: 'user_id' }
        )

    if (error) {
        console.error('Error saving custom columns:', error)
        return { error: error.message }
    }

    return { data: custom_columns }
}
