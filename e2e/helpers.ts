import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

export const PASSWORD = 'e2e-Password-123'

export type TestUser = { email: string; password: string; firstName: string; lastName: string }

/** A fresh user per test, so tests can run in parallel without sharing rows. */
export function newUser(firstName = 'Ada'): TestUser {
    return {
        email: `e2e-${randomUUID()}@example.com`,
        password: PASSWORD,
        firstName,
        lastName: 'Tester',
    }
}

export async function signUp(page: Page, user: TestUser = newUser()): Promise<TestUser> {
    await page.goto('/signup')
    await page.getByLabel('First name').fill(user.firstName)
    await page.getByLabel('Last name').fill(user.lastName)
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(user.password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page).toHaveURL('/dashboard')
    await expect(page.getByRole('heading', { name: `Welcome, ${user.firstName} ${user.lastName}!` })).toBeVisible()
    return user
}

export async function signIn(page: Page, user: TestUser) {
    await page.goto('/login')
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(user.password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/dashboard')
}

type NewApplication = { company: string; role: string; status?: string; appliedAt?: string; notes?: string }

export async function addApplication(page: Page, app: NewApplication) {
    await page.getByRole('button', { name: 'Add application' }).click()
    await page.getByLabel('New application company').fill(app.company)
    await page.getByLabel('New application position').fill(app.role)
    if (app.appliedAt) await page.getByLabel('New application date applied').fill(app.appliedAt)
    if (app.notes) await page.getByLabel('New application notes').fill(app.notes)
    if (app.status) {
        const draft = page.getByRole('row').filter({ has: page.getByLabel('New application company') })
        await draft.getByRole('button', { name: 'Applied', exact: true }).click()
        // The status menu is rendered at the end of the page, after every row.
        await page.getByRole('button', { name: app.status, exact: true }).last().click()
    }
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(rowFor(page, app.company)).toBeVisible()
}

/** The table row for an application, found by its delete button's label. */
export function rowFor(page: Page, company: string) {
    return page
        .getByRole('row')
        .filter({ has: page.getByRole('button', { name: `Delete ${company} application`, exact: true }) })
}

/** The count above the table, e.g. "2 applications" or "1 of 2 applications". */
export function applicationCount(page: Page) {
    return page.getByText(/^\d+( of \d+)? applications$/)
}

/** Waits until the debounced auto-save has written everything. */
export async function waitForSaved(page: Page) {
    await expect(page.getByRole('status')).toHaveText('Saved', { timeout: 10_000 })
}
