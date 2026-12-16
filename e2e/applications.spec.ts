import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { addApplication, applicationCount, rowFor, signUp, waitForSaved } from './helpers'

test.beforeEach(async ({ page }) => {
    await signUp(page)
})

test('a new user starts with an empty table', async ({ page }) => {
    await expect(page.getByText('No applications yet.')).toBeVisible()
    await expect(applicationCount(page)).toHaveText('0 applications')
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled()
})

test('adding an application requires company and position', async ({ page }) => {
    await page.getByRole('button', { name: 'Add application' }).click()
    await page.getByLabel('New application company').fill('Acme')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByText('Please fill in Company and Position fields')).toBeVisible()
    await expect(applicationCount(page)).toHaveText('0 applications')
})

test('an added application is saved to the database', async ({ page }) => {
    await addApplication(page, {
        company: 'Acme',
        role: 'Frontend Engineer',
        status: 'Interview',
        appliedAt: '2026-11-02',
        notes: 'Referred by a friend',
    })

    await page.reload()
    const row = rowFor(page, 'Acme')
    await expect(row.getByLabel('Company')).toHaveValue('Acme')
    await expect(row.getByLabel('Position')).toHaveValue('Frontend Engineer')
    await expect(row.getByRole('button', { name: 'Interview', exact: true })).toBeVisible()
    await expect(row.getByLabel('Date Applied')).toHaveValue('2026-11-02')
    await expect(row.getByText('Referred by a friend')).toBeVisible()
    await expect(applicationCount(page)).toHaveText('1 applications')
})

// Regression test for the auto-save bug: editing two fields within the
// debounce window used to save only the last one.
test('auto-save keeps every field edited within the debounce window', async ({ page }) => {
    await addApplication(page, { company: 'Acme', role: 'Engineer' })
    const row = rowFor(page, 'Acme')

    await row.getByLabel('Position').fill('Senior Engineer')
    await row.getByLabel('Date Applied').fill('2026-10-15')
    await row.getByLabel('Company').fill('Acme Corp')
    await waitForSaved(page)

    await page.reload()
    const saved = rowFor(page, 'Acme Corp')
    await expect(saved.getByLabel('Company')).toHaveValue('Acme Corp')
    await expect(saved.getByLabel('Position')).toHaveValue('Senior Engineer')
    await expect(saved.getByLabel('Date Applied')).toHaveValue('2026-10-15')
})

test('changing the status is saved', async ({ page }) => {
    await addApplication(page, { company: 'Acme', role: 'Engineer' })
    const row = rowFor(page, 'Acme')

    await row.getByRole('button', { name: 'Applied', exact: true }).click()
    await page.getByRole('button', { name: 'Offer', exact: true }).click()
    await expect(row.getByRole('button', { name: 'Offer', exact: true })).toBeVisible()
    await waitForSaved(page)

    await page.reload()
    await expect(rowFor(page, 'Acme').getByRole('button', { name: 'Offer', exact: true })).toBeVisible()
})

test('search and status filter narrow the table', async ({ page }) => {
    await addApplication(page, { company: 'Acme', role: 'Frontend Engineer', notes: 'remote' })
    await addApplication(page, { company: 'Globex', role: 'Backend Engineer', status: 'Rejected' })
    await expect(applicationCount(page)).toHaveText('2 applications')

    await page.getByLabel('Search applications').fill('backend')
    await expect(rowFor(page, 'Globex')).toBeVisible()
    await expect(rowFor(page, 'Acme')).toHaveCount(0)
    await expect(applicationCount(page)).toHaveText('1 of 2 applications')

    // Notes are searched too.
    await page.getByLabel('Search applications').fill('REMOTE')
    await expect(rowFor(page, 'Acme')).toBeVisible()
    await expect(rowFor(page, 'Globex')).toHaveCount(0)

    await page.getByLabel('Filter by status').selectOption('Rejected')
    await expect(page.getByText('No applications match your filters.')).toBeVisible()

    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(applicationCount(page)).toHaveText('2 applications')
    await page.getByLabel('Filter by status').selectOption('Rejected')
    await expect(rowFor(page, 'Globex')).toBeVisible()
    await expect(rowFor(page, 'Acme')).toHaveCount(0)
})

test('CSV export downloads the filtered rows', async ({ page }) => {
    await addApplication(page, { company: 'Acme', role: 'Engineer' })
    await addApplication(page, { company: 'Globex', role: 'Designer', status: 'Offer' })
    await page.getByLabel('Filter by status').selectOption('Offer')

    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV' }).click()
    const download = await downloadPromise

    expect(download.suggestedFilename()).toMatch(/^job-applications-\d{4}-\d{2}-\d{2}\.csv$/)
    const csv = await readFile(await download.path(), 'utf8')
    expect(csv).toContain('Globex')
    expect(csv).toContain('Designer')
    expect(csv).not.toContain('Acme')
})

test('deleting asks for confirmation and removes the row', async ({ page }) => {
    await addApplication(page, { company: 'Acme', role: 'Engineer' })
    await addApplication(page, { company: 'Globex', role: 'Designer' })

    await page.getByRole('button', { name: 'Delete Acme application' }).click()
    // The trash icon turns into Delete / Cancel for that row.
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(rowFor(page, 'Acme')).toBeVisible()

    await page.getByRole('button', { name: 'Delete Acme application' }).click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(rowFor(page, 'Acme')).toHaveCount(0)
    await expect(applicationCount(page)).toHaveText('1 applications')

    await page.reload()
    await expect(rowFor(page, 'Globex')).toBeVisible()
    await expect(rowFor(page, 'Acme')).toHaveCount(0)
})

test('the stats tab counts applications by status', async ({ page }) => {
    await addApplication(page, { company: 'Acme', role: 'Engineer', status: 'Interview' })
    await addApplication(page, { company: 'Globex', role: 'Designer', status: 'Interview' })
    await addApplication(page, { company: 'Initech', role: 'Analyst', status: 'Rejected' })

    await page.getByRole('button', { name: 'Stats', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Application Statistics' })).toBeVisible()

    // Each legend entry reads "<status><count>".
    const legend = (status: string) => page.locator('div').filter({ hasText: new RegExp(`^\\s*${status}\\s*\\d+\\s*$`) })
    await expect(legend('Applied')).toHaveText(/0$/)
    await expect(legend('Interview')).toHaveText(/2$/)
    await expect(legend('Offer')).toHaveText(/0$/)
    await expect(legend('Rejected')).toHaveText(/1$/)
    await expect(page.getByText('Total').locator('..')).toContainText('3')
})

test('custom columns and their values survive a reload', async ({ page }) => {
    await page.getByRole('button', { name: 'Columns' }).click()
    await page.getByLabel('New column name').fill('Salary')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    // Typed but never added: closing the modal adds it anyway.
    await page.getByLabel('New column name').fill('Referral')
    await page.getByRole('button', { name: 'Done' }).click()
    await expect(page.getByRole('columnheader', { name: 'Salary' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Referral' })).toBeVisible()

    await addApplication(page, { company: 'Acme', role: 'Engineer' })
    await rowFor(page, 'Acme').getByLabel('Salary').fill('120k')
    await waitForSaved(page)

    await page.reload()
    await expect(page.getByRole('columnheader', { name: 'Salary' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Referral' })).toBeVisible()
    await expect(rowFor(page, 'Acme').getByLabel('Salary')).toHaveValue('120k')

    // Renaming and removing are saved too.
    await page.getByRole('button', { name: 'Columns' }).click()
    await page.getByRole('button', { name: 'Delete column Referral' }).click()
    await page.getByLabel('Column name', { exact: true }).fill('Base salary')
    await page.getByRole('button', { name: 'Done' }).click()
    await page.reload()
    await expect(page.getByRole('columnheader', { name: 'Base salary' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Referral' })).toHaveCount(0)
    await expect(rowFor(page, 'Acme').getByLabel('Base salary')).toHaveValue('120k')
})
