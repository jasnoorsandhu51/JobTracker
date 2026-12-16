import { expect, test } from '@playwright/test'
import { newUser, signIn, signUp } from './helpers'

test('landing page links to sign up and sign in', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /sign up|get started/i }).first().click()
    await expect(page).toHaveURL('/signup')
    await page.getByRole('link', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/login')
})

test('signed-out visitors are sent from the dashboard to sign in', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL('/login')
})

test('sign up, sign out, and sign back in', async ({ page }) => {
    const user = await signUp(page)

    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('/')
    await page.goto('/dashboard')
    await expect(page).toHaveURL('/login')

    await signIn(page, user)
    await expect(page.getByRole('heading', { name: `Welcome, ${user.firstName} ${user.lastName}!` })).toBeVisible()
})

test('a wrong password shows the error from Supabase', async ({ page }) => {
    const user = await signUp(page)
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('/')

    await page.goto('/login')
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill('not-the-password')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('heading', { name: 'Authentication Error' })).toBeVisible()
    await expect(page.getByText('Invalid login credentials')).toBeVisible()
})

test('signing up with an email that is taken shows an error', async ({ page }) => {
    const user = await signUp(page)
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('/')

    await page.goto('/signup')
    await page.getByLabel('First name').fill('Someone')
    await page.getByLabel('Last name').fill('Else')
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(newUser().password)
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page.getByRole('alert').filter({ hasText: /already registered/i })).toBeVisible()
    await expect(page).toHaveURL('/signup')
})
