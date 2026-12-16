// Pure helpers for the applications table: filtering and CSV export.
// Kept free of React so they can be unit tested directly.

export type FilterableApplication = {
    company: string
    role: string
    status: string
    applied_at: string
    notes: string
    custom_fields?: Record<string, string>
}

export const ALL_STATUSES = 'All'

export function filterApplications<T extends FilterableApplication>(
    apps: T[],
    query: string,
    status: string
): T[] {
    const q = query.trim().toLowerCase()
    return apps.filter((app) => {
        if (status !== ALL_STATUSES && app.status !== status) return false
        if (!q) return true
        const haystack = [
            app.company,
            app.role,
            app.notes,
            ...Object.values(app.custom_fields ?? {}),
        ]
        return haystack.some((value) => value?.toLowerCase().includes(q))
    })
}

// Quote a CSV cell, and neutralize leading characters that spreadsheet apps
// would otherwise interpret as a formula (CSV injection).
export function escapeCsvCell(value: unknown): string {
    let text = value == null ? '' : String(value)
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
}

export function applicationsToCsv<T extends FilterableApplication>(
    apps: T[],
    customColumns: { id: string; name: string }[] = []
): string {
    const header = ['Company', 'Position', 'Status', 'Date Applied', 'Notes', ...customColumns.map((c) => c.name)]
    const rows = apps.map((app) => [
        app.company,
        app.role,
        app.status,
        app.applied_at,
        app.notes,
        ...customColumns.map((c) => app.custom_fields?.[c.id] ?? ''),
    ])
    return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
}

export function downloadCsv(csv: string, filename: string) {
    // BOM so Excel opens UTF-8 (accents, emoji) correctly.
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
}

export type CustomColumn = { id: string; name: string }

export const MAX_CUSTOM_COLUMNS = 30
export const MAX_COLUMN_NAME_LENGTH = 60

// Accept only a well-formed column list: it comes from the client (when
// saving) and from a jsonb column (when loading), so neither is trusted.
// Blank names become "Untitled" rather than dropping the column, which
// would hide the values stored under it.
export function sanitizeCustomColumns(input: unknown): CustomColumn[] {
    if (!Array.isArray(input)) return []
    const seen = new Set<string>()
    const columns: CustomColumn[] = []
    for (const item of input) {
        if (!item || typeof item !== 'object') continue
        const { id, name } = item as Record<string, unknown>
        if (typeof id !== 'string' || !id.trim() || id.length > 64 || seen.has(id)) continue
        if (typeof name !== 'string') continue
        seen.add(id)
        columns.push({ id, name: name.trim().slice(0, MAX_COLUMN_NAME_LENGTH) || 'Untitled' })
        if (columns.length === MAX_CUSTOM_COLUMNS) break
    }
    return columns
}
