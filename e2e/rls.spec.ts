import { expect, test } from '@playwright/test'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { supabaseTestEnv } from './env'
import { addApplication, newUser, rowFor, signUp } from './helpers'

// The app's queries filter by user_id, but Row Level Security is what actually
// isolates users. These tests go straight to the database API as one user and
// try to read and change another user's rows.

const { url, anonKey } = supabaseTestEnv()

function client(): SupabaseClient {
    return createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function signedInClient(): Promise<{ db: SupabaseClient; userId: string }> {
    const db = client()
    const user = newUser()
    const { data, error } = await db.auth.signUp({ email: user.email, password: user.password })
    if (error) throw error
    expect(data.session, 'local Supabase should not require email confirmation').not.toBeNull()
    return { db, userId: data.user!.id }
}

test.describe('Row Level Security', () => {
    let alice: { db: SupabaseClient; userId: string }
    let bob: { db: SupabaseClient; userId: string }
    let aliceRowId: string

    test.beforeEach(async () => {
        alice = await signedInClient()
        bob = await signedInClient()
        const { data, error } = await alice.db
            .from('applications')
            .insert({ company: 'Alice Co', role: 'Engineer', user_id: alice.userId })
            .select()
            .single()
        if (error) throw error
        aliceRowId = data.id
    })

    test('a user cannot read another user’s rows', async () => {
        const { data, error } = await bob.db.from('applications').select('*')
        expect(error).toBeNull()
        expect(data).toEqual([])

        const own = await alice.db.from('applications').select('id')
        expect(own.data).toEqual([{ id: aliceRowId }])
    })

    test('a user cannot update or delete another user’s rows', async () => {
        const updated = await bob.db.from('applications').update({ company: 'Hacked' }).eq('id', aliceRowId).select()
        expect(updated.data).toEqual([])

        const deleted = await bob.db.from('applications').delete().eq('id', aliceRowId).select()
        expect(deleted.data).toEqual([])

        const { data } = await alice.db.from('applications').select('company').eq('id', aliceRowId).single()
        expect(data).toEqual({ company: 'Alice Co' })
    })

    test('a user cannot insert rows owned by someone else', async () => {
        const { error } = await bob.db
            .from('applications')
            .insert({ company: 'Planted', role: 'Engineer', user_id: alice.userId })
        expect(error?.code).toBe('42501') // insufficient_privilege: RLS check failed

        const { data } = await alice.db.from('applications').select('company')
        expect(data).toEqual([{ company: 'Alice Co' }])
    })

    test('a user cannot read or overwrite another user’s column settings', async () => {
        const columns = [{ id: 'c1', name: 'Salary' }]
        const saved = await alice.db.from('user_settings').insert({ user_id: alice.userId, custom_columns: columns })
        expect(saved.error).toBeNull()

        const read = await bob.db.from('user_settings').select('*')
        expect(read.error).toBeNull()
        expect(read.data).toEqual([])

        const updated = await bob.db.from('user_settings').update({ custom_columns: [] }).eq('user_id', alice.userId).select()
        expect(updated.data).toEqual([])

        const upserted = await bob.db
            .from('user_settings')
            .upsert({ user_id: alice.userId, custom_columns: [] }, { onConflict: 'user_id' })
        expect(upserted.error?.code).toBe('42501')

        const { data } = await alice.db.from('user_settings').select('custom_columns').single()
        expect(data).toEqual({ custom_columns: columns })

        const anon = await client().from('user_settings').select('*')
        expect(anon.error?.code).toBe('42501')
    })

    test('signed-out requests cannot read anything', async () => {
        const { data, error } = await client().from('applications').select('*')
        // anon has no grant on the table at all.
        expect(data).toBeNull()
        expect(error?.code).toBe('42501')
    })
})

test('each user sees only their own applications in the app', async ({ browser }) => {
    const aliceContext = await browser.newContext()
    const alicePage = await aliceContext.newPage()
    await signUp(alicePage, newUser('Alice'))
    await addApplication(alicePage, { company: 'Alice Co', role: 'Engineer' })

    const bobContext = await browser.newContext()
    const bobPage = await bobContext.newPage()
    await signUp(bobPage, newUser('Bob'))
    await expect(bobPage.getByText('No applications yet.')).toBeVisible()
    await expect(rowFor(bobPage, 'Alice Co')).toHaveCount(0)

    await alicePage.reload()
    await expect(rowFor(alicePage, 'Alice Co')).toBeVisible()

    await aliceContext.close()
    await bobContext.close()
})
