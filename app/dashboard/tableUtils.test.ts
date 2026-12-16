import { describe, expect, it } from 'vitest'
import { ALL_STATUSES, MAX_COLUMN_NAME_LENGTH, MAX_CUSTOM_COLUMNS, applicationsToCsv, escapeCsvCell, filterApplications, sanitizeCustomColumns } from './tableUtils'

const apps = [
    { company: 'Stripe', role: 'Frontend Engineer', status: 'Applied', applied_at: '2026-11-01', notes: 'Referral from Sam', custom_fields: { location: 'Toronto' } },
    { company: 'Figma', role: 'Software Engineer Intern', status: 'Interview', applied_at: '2026-11-03', notes: '' },
    { company: 'Datadog', role: 'Data Engineer', status: 'Rejected', applied_at: '2026-10-20', notes: 'ghosted' },
]

describe('filterApplications', () => {
    it('returns everything with no query and All statuses', () => {
        expect(filterApplications(apps, '', ALL_STATUSES)).toHaveLength(3)
    })

    it('filters by status', () => {
        expect(filterApplications(apps, '', 'Interview').map(a => a.company)).toEqual(['Figma'])
    })

    it('matches company, role and notes case-insensitively, ignoring surrounding spaces', () => {
        expect(filterApplications(apps, '  STRIPE ', ALL_STATUSES).map(a => a.company)).toEqual(['Stripe'])
        expect(filterApplications(apps, 'intern', ALL_STATUSES).map(a => a.company)).toEqual(['Figma'])
        expect(filterApplications(apps, 'ghosted', ALL_STATUSES).map(a => a.company)).toEqual(['Datadog'])
    })

    it('matches custom field values', () => {
        expect(filterApplications(apps, 'toronto', ALL_STATUSES).map(a => a.company)).toEqual(['Stripe'])
    })

    it('combines query and status', () => {
        expect(filterApplications(apps, 'engineer', 'Rejected').map(a => a.company)).toEqual(['Datadog'])
        expect(filterApplications(apps, 'stripe', 'Rejected')).toEqual([])
    })
})

describe('escapeCsvCell', () => {
    it('quotes cells and doubles embedded quotes', () => {
        expect(escapeCsvCell('say "hi", ok')).toBe('"say ""hi"", ok"')
    })

    it('writes null and undefined as empty cells', () => {
        expect(escapeCsvCell(null)).toBe('""')
        expect(escapeCsvCell(undefined)).toBe('""')
    })

    it.each(['=HYPERLINK("http://x")', '+1', '-2+3', '@SUM(A1)', '\tcmd'])(
        'neutralizes formula-looking cell %j (CSV injection)',
        (value) => {
            expect(escapeCsvCell(value).startsWith(`"'`)).toBe(true)
        }
    )
})

describe('applicationsToCsv', () => {
    it('writes a header and one CRLF-separated row per application, with custom columns', () => {
        const csv = applicationsToCsv(apps.slice(0, 2), [{ id: 'location', name: 'Location' }])
        expect(csv.split('\r\n')).toEqual([
            '"Company","Position","Status","Date Applied","Notes","Location"',
            '"Stripe","Frontend Engineer","Applied","2026-11-01","Referral from Sam","Toronto"',
            '"Figma","Software Engineer Intern","Interview","2026-11-03","",""',
        ])
    })
})

describe('sanitizeCustomColumns', () => {
    it('keeps a well-formed list in order', () => {
        const columns = [{ id: '1', name: 'Salary' }, { id: '2', name: 'Referral' }]
        expect(sanitizeCustomColumns(columns)).toEqual(columns)
    })

    it('returns an empty list for anything that is not an array', () => {
        expect(sanitizeCustomColumns(null)).toEqual([])
        expect(sanitizeCustomColumns(undefined)).toEqual([])
        expect(sanitizeCustomColumns({ id: '1', name: 'Salary' })).toEqual([])
        expect(sanitizeCustomColumns('[]')).toEqual([])
    })

    it('drops malformed entries and duplicate ids, keeping the first', () => {
        const input = [
            { id: '1', name: 'Salary' },
            { id: '1', name: 'Duplicate' },
            { id: 2, name: 'Numeric id' },
            { id: '', name: 'Empty id' },
            { id: '3' },
            'Referral',
            null,
            { id: '4', name: 'Referral', extra: true },
        ]
        expect(sanitizeCustomColumns(input)).toEqual([{ id: '1', name: 'Salary' }, { id: '4', name: 'Referral' }])
    })

    it('trims names, names blank ones Untitled, and caps their length', () => {
        const long = 'x'.repeat(200)
        expect(sanitizeCustomColumns([
            { id: '1', name: '  Salary  ' },
            { id: '2', name: '   ' },
            { id: '3', name: long },
        ])).toEqual([
            { id: '1', name: 'Salary' },
            { id: '2', name: 'Untitled' },
            { id: '3', name: long.slice(0, MAX_COLUMN_NAME_LENGTH) },
        ])
    })

    it('keeps at most MAX_CUSTOM_COLUMNS columns', () => {
        const many = Array.from({ length: MAX_CUSTOM_COLUMNS + 5 }, (_, i) => ({ id: String(i), name: `C${i}` }))
        expect(sanitizeCustomColumns(many)).toHaveLength(MAX_CUSTOM_COLUMNS)
    })
})
