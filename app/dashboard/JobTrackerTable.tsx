'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    createColumnHelper,
} from '@tanstack/react-table'
import ActivityRings from '@/app/components/ActivityRings'
import { RING_COLORS, STATUSES } from '@/app/lib/status'
import { loadApplications as loadApps, createApplication, updateApplication, deleteApplication, loadCustomColumns, saveCustomColumns } from './actions'
import { ALL_STATUSES, applicationsToCsv, downloadCsv, filterApplications, sanitizeCustomColumns, type CustomColumn } from './tableUtils'
import { createAutoSaveQueue, type AutoSaveStatus } from './autoSaveQueue'
import StatusBadge from './StatusBadge'
import Overview from './Overview'
import StatsPanel from './StatsPanel'
import { toISODate } from './insights'

type Application = {
    id?: string
    company: string
    role: string
    status: string
    location?: string
    applied_at: string
    link?: string
    tags?: string[]
    notes: string
    custom_fields?: Record<string, string>
    user_id?: string
}

const CORE_COLUMN_IDS = ['company', 'role', 'status', 'applied_at', 'notes']
const COLUMN_WIDTHS: Record<string, number> = { company: 240, role: 220, status: 150, applied_at: 160, notes: 260 }
const CUSTOM_COLUMN_WIDTH = 180
const ACTIONS_WIDTH = 104

// The user's local date, so a late-evening application lands on today.
const emptyDraft = (): Application => ({ company: '', role: '', status: 'Applied', applied_at: toISODate(new Date()), notes: '', custom_fields: {} })

const columnHelper = createColumnHelper<Application>()

// Shared styles.
const cellInput =
    'w-full truncate rounded-lg bg-transparent px-2 py-1.5 text-sm text-zinc-200 outline-none transition-colors placeholder:text-zinc-600 hover:bg-white/4 focus:bg-white/6 focus:ring-1 focus:ring-white/15'
const draftInput = `${cellInput} bg-white/4 ring-1 ring-white/10 focus:ring-white/25`
const primaryButton =
    'inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200 disabled:opacity-50'
const secondaryButton =
    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-zinc-300 ring-1 ring-white/10 transition-colors hover:bg-white/4 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-zinc-300'
const fieldBase =
    'h-9 rounded-full bg-white/4 text-sm text-zinc-200 ring-1 ring-white/8 outline-none transition-shadow placeholder:text-zinc-500 focus:ring-white/25'

export default function JobTrackerTable() {
    const [apps, setApps] = useState<Application[]>([])
    const [loaded, setLoaded] = useState(false)
    const [newRow, setNewRow] = useState<Application>(emptyDraft)
    const [savingNew, setSavingNew] = useState(false)
    const [toast, setToast] = useState<string | null>(null)
    const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const [expandedNotes, setExpandedNotes] = useState<{ id: string; company: string; role: string; notes: string } | null>(null)
    const [editedNotes, setEditedNotes] = useState('')
    const [isEditingNotes, setIsEditingNotes] = useState(false)
    const [showNewRow, setShowNewRow] = useState(false)
    const [showCustomizeModal, setShowCustomizeModal] = useState(false)
    const [customColumns, setCustomColumns] = useState<CustomColumn[]>([])
    // The layout as last saved, to skip writes when the modal closes unchanged.
    const savedColumnsRef = useRef<CustomColumn[]>([])
    const [newColumnName, setNewColumnName] = useState('')
    const [draggedColumn, setDraggedColumn] = useState<string | null>(null)
    const [saveStatus, setSaveStatus] = useState<AutoSaveStatus>('idle')
    const savedIndicatorTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    // Latest rows, readable synchronously from event handlers between renders.
    const appsRef = useRef<Application[]>([])
    const [openStatusDropdown, setOpenStatusDropdown] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'applications' | 'stats'>('applications')
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState(ALL_STATUSES)
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

    const filteredApps = useMemo(
        () => filterApplications(apps, searchQuery, statusFilter),
        [apps, searchQuery, statusFilter]
    )
    const isFiltering = searchQuery.trim() !== '' || statusFilter !== ALL_STATUSES

    const handleExportCsv = () => {
        const csv = applicationsToCsv(filteredApps, customColumns)
        const date = new Date().toISOString().split('T')[0]
        downloadCsv(csv, `job-applications-${date}.csv`)
    }

    // Generate dynamic columns based on core + custom columns
    const columns = useMemo(() => {
        const coreColumns = [
            columnHelper.accessor('company', { header: 'Company', cell: (info) => info.getValue() }),
            columnHelper.accessor('role', { header: 'Position', cell: (info) => info.getValue() }),
            columnHelper.accessor('status', { header: 'Status', cell: (info) => info.getValue() }),
            columnHelper.accessor('applied_at', { header: 'Date Applied', cell: (info) => info.getValue() }),
            columnHelper.accessor('notes', { header: 'Notes', cell: (info) => info.getValue() }),
        ]

        // Add custom columns dynamically
        const dynamicColumns = customColumns.map((col) =>
            columnHelper.display({
                id: col.id,
                header: col.name,
                cell: (props) => {
                    const customFields = props.row.original.custom_fields || {}
                    return customFields[col.id] || ''
                },
            })
        )

        return [...coreColumns, ...dynamicColumns]
    }, [customColumns])

    const table = useReactTable({
        data: filteredApps,
        columns,
        getCoreRowModel: getCoreRowModel(),
    })

    // Load applications and the saved column layout on mount
    useEffect(() => {
        loadApplications()
        loadCustomColumns().then((columns) => {
            savedColumnsRef.current = columns
            setCustomColumns(columns)
        })
    }, [])

    const showToast = (message: string) => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
        setToast(message)
        toastTimeoutRef.current = setTimeout(() => setToast(null), 3500)
    }

    // Optimistic update: the edit shows immediately; the save queue persists it.
    const updateApps = useCallback((update: (prev: Application[]) => Application[]) => {
        appsRef.current = update(appsRef.current)
        setApps(appsRef.current)
    }, [])

    const [saveQueue] = useState(() =>
        createAutoSaveQueue<Partial<Application>>({
            save: (id, patch) => updateApplication(id, patch),
            delayMs: 1500,
            onError: (id, error) => console.error(`Failed to save application ${id}:`, error),
            onStatusChange: (status) => {
                if (savedIndicatorTimeoutRef.current) clearTimeout(savedIndicatorTimeoutRef.current)
                setSaveStatus(status)
                if (status === 'saved') {
                    savedIndicatorTimeoutRef.current = setTimeout(() => setSaveStatus('idle'), 2000)
                }
            },
        })
    )

    // Don't lose edits still waiting on the debounce when the user leaves.
    useEffect(() => {
        const flush = () => { void saveQueue.flushAll() }
        const onVisibilityChange = () => {
            if (document.visibilityState === 'hidden') flush()
        }
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!saveQueue.hasPending()) return
            flush()
            e.preventDefault()
        }
        document.addEventListener('visibilitychange', onVisibilityChange)
        window.addEventListener('beforeunload', onBeforeUnload)
        if (process.env.NODE_ENV === 'development') {
            // In the browser console: __autoSaveStats() → { edits, writes, failedWrites }
            ;(window as unknown as { __autoSaveStats?: () => unknown }).__autoSaveStats = saveQueue.stats
        }
        return () => {
            document.removeEventListener('visibilitychange', onVisibilityChange)
            window.removeEventListener('beforeunload', onBeforeUnload)
            flush()
        }
    }, [saveQueue])

    const loadApplications = async () => {
        const data: Application[] = await loadApps()
        // Re-apply edits not yet saved, so a reload can't revert what the user sees.
        const pending = saveQueue.pending()
        updateApps(() => data.map(app => {
            const patch = app.id ? pending.get(app.id) : undefined
            return patch ? { ...app, ...patch } : app
        }))
        setLoaded(true)
    }

    const handleCellEdit = (id: string, field: keyof Application, value: string) => {
        const patch = { [field]: value } as Partial<Application>
        updateApps(prev => prev.map(app => (app.id === id ? { ...app, ...patch } : app)))
        saveQueue.enqueue(id, patch)
    }

    const handleCustomFieldEdit = (id: string, fieldId: string, value: string) => {
        // Send the row's whole custom_fields: the column is replaced, not merged.
        const app = appsRef.current.find(a => a.id === id)
        const custom_fields = { ...app?.custom_fields, [fieldId]: value }
        updateApps(prev => prev.map(a => (a.id === id ? { ...a, custom_fields } : a)))
        saveQueue.enqueue(id, { custom_fields })
    }

    const handleAddCustomColumn = () => {
        if (!newColumnName.trim()) return
        const newColumn = {
            id: crypto.randomUUID(),
            name: newColumnName.trim()
        }
        setCustomColumns([...customColumns, newColumn])
        setNewColumnName('')
    }

    const handleRenameColumn = (id: string, newName: string) => {
        setCustomColumns(customColumns.map(col =>
            col.id === id ? { ...col, name: newName } : col
        ))
    }

    const handleDeleteColumn = (id: string) => {
        setCustomColumns(customColumns.filter(col => col.id !== id))
    }

    const handleReorderColumn = (draggedId: string, targetId: string) => {
        const draggedIndex = customColumns.findIndex(col => col.id === draggedId)
        const targetIndex = customColumns.findIndex(col => col.id === targetId)

        if (draggedIndex === -1 || targetIndex === -1) return

        const newColumns = [...customColumns]
        const [removed] = newColumns.splice(draggedIndex, 1)
        newColumns.splice(targetIndex, 0, removed)

        setCustomColumns(newColumns)
    }

    // Columns are edited freely in the modal and saved once when it closes.
    const closeCustomizeModal = async () => {
        setShowCustomizeModal(false)
        const pendingName = newColumnName.trim()
        // A name typed but not added yet is almost certainly meant to be added.
        const next = sanitizeCustomColumns(
            pendingName ? [...customColumns, { id: crypto.randomUUID(), name: pendingName }] : customColumns
        )
        setNewColumnName('')
        setCustomColumns(next)
        if (JSON.stringify(next) === JSON.stringify(savedColumnsRef.current)) return

        const result = await saveCustomColumns(next)
        if (result.error) {
            showToast("Couldn't save your columns. Open Columns and try again.")
            return
        }
        savedColumnsRef.current = next
    }

    const openDraft = () => {
        setActiveTab('applications')
        setShowNewRow(true)
    }

    const discardDraft = () => {
        setShowNewRow(false)
        setNewRow(emptyDraft())
    }

    const handleSaveNew = async () => {
        if (savingNew) return
        if (!newRow.company || !newRow.role) {
            showToast('Please fill in Company and Position fields')
            return
        }

        setSavingNew(true)
        const result = await createApplication({
            company: newRow.company,
            role: newRow.role,
            status: newRow.status,
            applied_at: newRow.applied_at,
            notes: newRow.notes,
            custom_fields: newRow.custom_fields,
        })
        setSavingNew(false)

        if (result.error) {
            console.error('Failed to save application:', result.error)
            return
        }

        // Reload applications from database
        await loadApplications()
        discardDraft()
    }

    const handleDelete = async (id: string) => {
        if (!id) return
        setPendingDeleteId(null)
        saveQueue.cancel(id)

        const result = await deleteApplication(id)

        if (result.error) {
            console.error('Failed to delete application:', result.error)
            return
        }

        updateApps(prev => prev.filter(app => app.id !== id))
    }

    const openNotes = (app: Application) => {
        if (!app.id) return
        setExpandedNotes({ id: app.id, company: app.company, role: app.role, notes: app.notes ?? '' })
        // An empty note opens straight into editing.
        setIsEditingNotes(!app.notes)
        setEditedNotes(app.notes ?? '')
    }

    const handleSaveNotes = async () => {
        if (!expandedNotes) return

        const result = await updateApplication(expandedNotes.id, {
            notes: editedNotes
        })

        if (result.error) {
            console.error('Failed to update notes:', result.error)
            return
        }

        const { id } = expandedNotes
        updateApps(prev => prev.map(app => (app.id === id ? { ...app, notes: editedNotes } : app)))

        setIsEditingNotes(false)
        setExpandedNotes(null)
    }

    const columnCount = table.getAllLeafColumns().length + 1
    const tableMinWidth =
        Object.values(COLUMN_WIDTHS).reduce((a, b) => a + b, 0) + customColumns.length * CUSTOM_COLUMN_WIDTH + ACTIONS_WIDTH

    return (
        <div className="space-y-6">
            <Overview apps={apps} />

            {/* Notes Modal */}
            {expandedNotes && (
                <Modal onClose={() => setExpandedNotes(null)} labelledBy="notes-title">
                    <div className="flex items-start justify-between gap-4 border-b border-white/6 px-6 py-5">
                        <div className="min-w-0">
                            <h3 id="notes-title" className="text-base font-semibold text-white">Notes</h3>
                            <p className="mt-0.5 truncate text-sm text-zinc-500">{expandedNotes.company} · {expandedNotes.role}</p>
                        </div>
                        <div className="flex items-center gap-1">
                            {!isEditingNotes && (
                                <button
                                    onClick={() => {
                                        setIsEditingNotes(true)
                                        setEditedNotes(expandedNotes.notes)
                                    }}
                                    className="rounded-full px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:bg-white/6 hover:text-white"
                                >
                                    Edit
                                </button>
                            )}
                            <CloseButton onClick={() => setExpandedNotes(null)} />
                        </div>
                    </div>
                    <div className="px-6 py-5">
                        {isEditingNotes ? (
                            <div className="space-y-4">
                                <textarea
                                    autoFocus
                                    value={editedNotes}
                                    onChange={(e) => setEditedNotes(e.target.value)}
                                    className="min-h-[200px] w-full resize-none rounded-xl bg-white/4 px-4 py-3 text-sm leading-relaxed text-zinc-200 outline-none ring-1 ring-white/10 placeholder:text-zinc-600 focus:ring-white/25"
                                    placeholder="Recruiter name, interview dates, salary range, how it went…"
                                />
                                <div className="flex justify-end gap-2">
                                    <button
                                        onClick={() => {
                                            if (!expandedNotes.notes) setExpandedNotes(null)
                                            setIsEditingNotes(false)
                                            setEditedNotes('')
                                        }}
                                        className={secondaryButton}
                                    >
                                        Cancel
                                    </button>
                                    <button onClick={handleSaveNotes} className={primaryButton}>
                                        Save
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-300">{expandedNotes.notes}</p>
                        )}
                    </div>
                </Modal>
            )}

            {/* Customize Modal */}
            {showCustomizeModal && (
                <Modal onClose={closeCustomizeModal} labelledBy="columns-title">
                    <div className="flex items-start justify-between gap-4 border-b border-white/6 px-6 py-5">
                        <div>
                            <h3 id="columns-title" className="text-base font-semibold text-white">Columns</h3>
                            <p className="mt-0.5 text-sm text-zinc-500">Add your own fields, like salary or referral.</p>
                        </div>
                        <CloseButton onClick={closeCustomizeModal} />
                    </div>

                    <div className="max-h-[60vh] space-y-6 overflow-y-auto px-6 py-5">
                        <section>
                            <h4 className="mb-2.5 text-xs font-medium uppercase tracking-wider text-zinc-500">Built in</h4>
                            <div className="flex flex-wrap gap-2">
                                {['Company', 'Position', 'Status', 'Date Applied', 'Notes'].map((col) => (
                                    <span key={col} className="rounded-full bg-white/4 px-3 py-1 text-sm text-zinc-400 ring-1 ring-white/6">
                                        {col}
                                    </span>
                                ))}
                            </div>
                        </section>

                        <section>
                            <h4 className="mb-2.5 text-xs font-medium uppercase tracking-wider text-zinc-500">Custom</h4>
                            {customColumns.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-white/10 py-6 text-center text-sm text-zinc-500">
                                    No custom columns yet.
                                </p>
                            ) : (
                                <ul className="space-y-1.5">
                                    {customColumns.map((col) => (
                                        <li
                                            key={col.id}
                                            draggable
                                            onDragStart={() => setDraggedColumn(col.id)}
                                            onDragEnd={() => setDraggedColumn(null)}
                                            onDragOver={(e) => {
                                                e.preventDefault()
                                                if (draggedColumn && draggedColumn !== col.id) {
                                                    handleReorderColumn(draggedColumn, col.id)
                                                }
                                            }}
                                            className={`group flex items-center gap-3 rounded-xl bg-white/4 px-3 py-2 ring-1 ring-white/6 transition-opacity ${draggedColumn === col.id ? 'opacity-40' : ''}`}
                                        >
                                            <span aria-hidden className="cursor-grab text-zinc-600 active:cursor-grabbing">
                                                <svg className="size-4" fill="currentColor" viewBox="0 0 24 24">
                                                    <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
                                                    <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
                                                    <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
                                                </svg>
                                            </span>
                                            <input
                                                type="text"
                                                value={col.name}
                                                onChange={(e) => handleRenameColumn(col.id, e.target.value)}
                                                aria-label="Column name"
                                                className="flex-1 bg-transparent text-sm text-zinc-200 outline-none"
                                            />
                                            <button
                                                onClick={() => handleDeleteColumn(col.id)}
                                                className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                                                title="Delete column"
                                                aria-label={`Delete column ${col.name}`}
                                            >
                                                <TrashIcon />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <form
                                className="mt-3 flex gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault()
                                    handleAddCustomColumn()
                                }}
                            >
                                <input
                                    type="text"
                                    value={newColumnName}
                                    onChange={(e) => setNewColumnName(e.target.value)}
                                    placeholder="New column name"
                                    aria-label="New column name"
                                    className={`${fieldBase} flex-1 px-4`}
                                />
                                <button type="submit" className={secondaryButton} disabled={!newColumnName.trim()}>
                                    Add
                                </button>
                            </form>
                        </section>
                    </div>

                    <div className="flex justify-end border-t border-white/6 px-6 py-4">
                        <button onClick={closeCustomizeModal} className={primaryButton}>
                            Done
                        </button>
                    </div>
                </Modal>
            )}

            {/* Error Toast */}
            {toast && (
                <div role="alert" className="pop-in fixed left-1/2 top-6 z-[110] -translate-x-1/2 rounded-full border border-white/10 bg-zinc-900 px-4 py-2.5 shadow-2xl shadow-black/60">
                    <div className="flex items-center gap-2.5 text-sm text-zinc-200">
                        <svg aria-hidden className="size-4 text-apply" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {toast}
                    </div>
                </div>
            )}

            <section className="overflow-hidden rounded-3xl border border-white/6 bg-zinc-900/40">
                {/* Tabs, count, save state, primary action */}
                <div className="flex flex-wrap items-center gap-3 border-b border-white/6 px-4 py-3">
                    <div className="inline-flex rounded-full bg-white/4 p-1 ring-1 ring-white/6">
                        {(['applications', 'stats'] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                aria-pressed={activeTab === tab}
                                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${activeTab === tab ? 'bg-white/10 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
                            >
                                {tab === 'applications' ? 'Applications' : 'Stats'}
                            </button>
                        ))}
                    </div>
                    <span className="text-sm tabular-nums text-zinc-500">
                        {loaded ? `${isFiltering ? `${filteredApps.length} of ${apps.length}` : apps.length} applications` : 'Loading…'}
                    </span>
                    <SaveIndicator status={saveStatus} />
                    <button onClick={openDraft} className={`${primaryButton} ml-auto`}>
                        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 5v14m7-7H5" />
                        </svg>
                        Add application
                    </button>
                </div>

                {activeTab === 'applications' ? (
                    <>
                        {/* Search, filter, columns, export */}
                        <div className="flex flex-wrap items-center gap-2 border-b border-white/6 px-4 py-3">
                            <div className="relative min-w-[220px] max-w-sm flex-1">
                                <svg aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                                </svg>
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search company, position, notes…"
                                    aria-label="Search applications"
                                    className={`${fieldBase} w-full pl-10 pr-4`}
                                />
                            </div>
                            <div className="relative">
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    aria-label="Filter by status"
                                    className={`${fieldBase} cursor-pointer appearance-none pl-4 pr-9`}
                                >
                                    {[ALL_STATUSES, ...STATUSES].map((s) => (
                                        <option key={s} value={s} className="bg-zinc-900">
                                            {s === ALL_STATUSES ? 'All statuses' : s}
                                        </option>
                                    ))}
                                </select>
                                <svg aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                            {isFiltering && (
                                <button
                                    onClick={() => {
                                        setSearchQuery('')
                                        setStatusFilter(ALL_STATUSES)
                                    }}
                                    className="rounded-full px-3 py-2 text-sm text-zinc-400 transition-colors hover:text-white"
                                >
                                    Clear filters
                                </button>
                            )}
                            <div className="ml-auto flex items-center gap-2">
                                <button onClick={() => setShowCustomizeModal(true)} className={secondaryButton}>
                                    <svg aria-hidden className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 4.5v15m6-15v15M4.5 4.5h15a1.5 1.5 0 011.5 1.5v12a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 18V6a1.5 1.5 0 011.5-1.5z" />
                                    </svg>
                                    Columns
                                </button>
                                <button onClick={handleExportCsv} disabled={filteredApps.length === 0} className={secondaryButton}>
                                    <svg aria-hidden className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
                                    </svg>
                                    Export CSV
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full table-fixed" style={{ minWidth: tableMinWidth }}>
                                <thead>
                                    <tr className="border-b border-white/6">
                                        {table.getHeaderGroups().map((headerGroup) =>
                                            headerGroup.headers.map((header) => (
                                                <th
                                                    key={header.id}
                                                    className="px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-wider text-zinc-500"
                                                    style={{ width: COLUMN_WIDTHS[header.id] ?? CUSTOM_COLUMN_WIDTH }}
                                                >
                                                    {flexRender(header.column.columnDef.header, header.getContext())}
                                                </th>
                                            ))
                                        )}
                                        <th className="px-4 py-2.5" style={{ width: ACTIONS_WIDTH }}>
                                            <span className="sr-only">Actions</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {/* New Row: at the top, where the eye already is after clicking Add */}
                                    {showNewRow && (
                                        <tr
                                            className="border-b border-white/6 bg-white/[0.025]"
                                            onKeyDown={(e) => {
                                                if (!(e.target instanceof HTMLInputElement)) return
                                                if (e.key === 'Enter') handleSaveNew()
                                                if (e.key === 'Escape') discardDraft()
                                            }}
                                        >
                                            <td className="px-2 py-2.5">
                                                <div className="flex items-center gap-3 pl-2">
                                                    <CompanyAvatar name={newRow.company} />
                                                    <input
                                                        autoFocus
                                                        type="text"
                                                        value={newRow.company}
                                                        onChange={(e) => setNewRow({ ...newRow, company: e.target.value })}
                                                        placeholder="Company"
                                                        aria-label="New application company"
                                                        className={draftInput}
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-2 py-2.5">
                                                <input
                                                    type="text"
                                                    value={newRow.role}
                                                    onChange={(e) => setNewRow({ ...newRow, role: e.target.value })}
                                                    placeholder="Position"
                                                    aria-label="New application position"
                                                    className={draftInput}
                                                />
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <StatusBadge
                                                    status={newRow.status}
                                                    open={openStatusDropdown === 'new-row'}
                                                    onOpenChange={(open) => setOpenStatusDropdown(open ? 'new-row' : null)}
                                                    onChange={(value) => setNewRow({ ...newRow, status: value })}
                                                />
                                            </td>
                                            <td className="px-2 py-2.5">
                                                <input
                                                    type="date"
                                                    value={newRow.applied_at}
                                                    onChange={(e) => setNewRow({ ...newRow, applied_at: e.target.value })}
                                                    aria-label="New application date applied"
                                                    className={draftInput}
                                                />
                                            </td>
                                            <td className="px-2 py-2.5">
                                                <input
                                                    type="text"
                                                    value={newRow.notes}
                                                    onChange={(e) => setNewRow({ ...newRow, notes: e.target.value })}
                                                    placeholder="Notes"
                                                    aria-label="New application notes"
                                                    className={draftInput}
                                                />
                                            </td>
                                            {customColumns.map((col) => (
                                                <td key={col.id} className="px-2 py-2.5">
                                                    <input
                                                        type="text"
                                                        value={newRow.custom_fields?.[col.id] || ''}
                                                        onChange={(e) =>
                                                            setNewRow({ ...newRow, custom_fields: { ...newRow.custom_fields, [col.id]: e.target.value } })
                                                        }
                                                        placeholder={col.name}
                                                        aria-label={`New application ${col.name}`}
                                                        className={draftInput}
                                                    />
                                                </td>
                                            ))}
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        onClick={handleSaveNew}
                                                        disabled={savingNew}
                                                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-50"
                                                    >
                                                        Save
                                                    </button>
                                                    <button
                                                        onClick={discardDraft}
                                                        className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-white/6 hover:text-white"
                                                        title="Discard draft entry"
                                                        aria-label="Discard draft entry"
                                                    >
                                                        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                    {!loaded && <SkeletonRows columns={columnCount} />}

                                    {loaded && apps.length === 0 && !showNewRow && (
                                        <tr>
                                            <td colSpan={columnCount}>
                                                <div className="flex flex-col items-center px-6 py-16 text-center">
                                                    <ActivityRings
                                                        size={72}
                                                        stroke={8}
                                                        gap={2.5}
                                                        rings={[
                                                            { progress: 0, color: RING_COLORS.apply },
                                                            { progress: 0, color: RING_COLORS.interview },
                                                            { progress: 0, color: RING_COLORS.offer },
                                                        ]}
                                                    />
                                                    <p className="mt-5 text-sm font-medium text-zinc-200">No applications yet.</p>
                                                    <p className="mt-1 text-sm text-zinc-500">Log your first one and start closing your rings.</p>
                                                    <button onClick={openDraft} className={`${secondaryButton} mt-5`}>
                                                        Log your first application
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    {apps.length > 0 && filteredApps.length === 0 && (
                                        <tr>
                                            <td colSpan={columnCount} className="py-14 text-center text-sm text-zinc-500">
                                                <p>No applications match your filters.</p>
                                            </td>
                                        </tr>
                                    )}

                                    {table.getRowModel().rows.map((row) => (
                                        <tr key={row.id} className="group border-b border-white/4 transition-colors last:border-0 hover:bg-white/2">
                                            {row.getVisibleCells().map((cell) => {
                                                const columnId = cell.column.id
                                                const isCustomColumn = !CORE_COLUMN_IDS.includes(columnId)
                                                const currentValue = isCustomColumn
                                                    ? row.original.custom_fields?.[columnId]
                                                    : row.original[columnId as keyof Application]
                                                const columnLabel = String(cell.column.columnDef.header)

                                                if (columnId === 'notes') {
                                                    // Click to read or edit the full note.
                                                    return (
                                                        <td key={cell.id} className="px-2 py-2.5">
                                                            <button
                                                                onClick={() => openNotes(row.original)}
                                                                className={`block w-full truncate rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-white/4 ${row.original.notes ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-400'}`}
                                                            >
                                                                {row.original.notes || 'Add a note'}
                                                            </button>
                                                        </td>
                                                    )
                                                }

                                                if (columnId === 'status') {
                                                    return (
                                                        <td key={cell.id} className="px-4 py-2.5">
                                                            <StatusBadge
                                                                status={currentValue as string}
                                                                open={openStatusDropdown === row.original.id}
                                                                onOpenChange={(open) => setOpenStatusDropdown(open ? row.original.id! : null)}
                                                                onChange={(value) => handleCellEdit(row.original.id!, 'status', value)}
                                                            />
                                                        </td>
                                                    )
                                                }

                                                return (
                                                    <td key={cell.id} className="px-2 py-2.5">
                                                        {columnId === 'company' ? (
                                                            <div className="flex items-center gap-3 pl-2">
                                                                <CompanyAvatar name={row.original.company} />
                                                                <input
                                                                    type="text"
                                                                    value={currentValue as string}
                                                                    onChange={(e) => handleCellEdit(row.original.id!, 'company', e.target.value)}
                                                                    aria-label={columnLabel}
                                                                    className={`${cellInput} font-medium text-white`}
                                                                />
                                                            </div>
                                                        ) : columnId === 'applied_at' ? (
                                                            <input
                                                                type="date"
                                                                value={currentValue as string}
                                                                onChange={(e) => handleCellEdit(row.original.id!, 'applied_at', e.target.value)}
                                                                aria-label={columnLabel}
                                                                className={`${cellInput} tabular-nums text-zinc-400`}
                                                            />
                                                        ) : isCustomColumn ? (
                                                            <input
                                                                type="text"
                                                                value={(currentValue as string) || ''}
                                                                onChange={(e) => handleCustomFieldEdit(row.original.id!, columnId, e.target.value)}
                                                                aria-label={columnLabel}
                                                                placeholder="—"
                                                                className={cellInput}
                                                            />
                                                        ) : (
                                                            <input
                                                                type="text"
                                                                value={currentValue as string}
                                                                onChange={(e) => handleCellEdit(row.original.id!, columnId as keyof Application, e.target.value)}
                                                                aria-label={columnLabel}
                                                                className={cellInput}
                                                            />
                                                        )}
                                                    </td>
                                                )
                                            })}
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center justify-end">
                                                    {pendingDeleteId === row.original.id ? (
                                                        <div className="pop-in flex items-center gap-1 text-xs">
                                                            <button
                                                                onClick={() => handleDelete(row.original.id!)}
                                                                className="rounded-full bg-red-500/15 px-2.5 py-1 font-medium text-red-400 transition-colors hover:bg-red-500/25"
                                                            >
                                                                Delete
                                                            </button>
                                                            <button
                                                                onClick={() => setPendingDeleteId(null)}
                                                                className="rounded-full px-2 py-1 text-zinc-400 transition-colors hover:text-white"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => setPendingDeleteId(row.original.id!)}
                                                            className="rounded-lg p-1.5 text-zinc-600 opacity-60 transition-all hover:bg-red-500/10 hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100"
                                                            title="Delete"
                                                            aria-label={`Delete ${row.original.company} application`}
                                                        >
                                                            <TrashIcon />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <StatsPanel apps={apps} />
                )}
            </section>
        </div>
    )
}

/** Inline auto-save state. The one live region on the page; the E2E tests wait on it. */
function SaveIndicator({ status }: { status: AutoSaveStatus }) {
    return (
        <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-xs">
            {status === 'saving' ? (
                <>
                    <svg aria-hidden className="size-3.5 animate-spin text-zinc-400" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span className="text-zinc-400">Saving...</span>
                </>
            ) : status === 'error' ? (
                <>
                    <svg aria-hidden className="size-3.5 text-apply" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                    <span className="text-apply">Not saved, will retry on your next edit</span>
                </>
            ) : status === 'saved' ? (
                <>
                    <svg aria-hidden className="size-3.5 text-interview" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-zinc-400">Saved</span>
                </>
            ) : null}
        </span>
    )
}

function CompanyAvatar({ name }: { name: string }) {
    // A stable hue per company, so the same company always gets the same tile.
    let hash = 0
    for (const ch of name.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) | 0
    const hue = Math.abs(hash) % 360
    return (
        <span
            aria-hidden
            className="grid size-7 shrink-0 place-items-center rounded-lg text-xs font-semibold"
            style={name ? { background: `hsl(${hue} 45% 18%)`, color: `hsl(${hue} 80% 78%)` } : { background: 'rgba(255,255,255,0.05)', color: '#52525b' }}
        >
            {name.trim()[0]?.toUpperCase() ?? '+'}
        </span>
    )
}

function SkeletonRows({ columns }: { columns: number }) {
    return (
        <>
            {Array.from({ length: 4 }, (_, i) => (
                <tr key={i} className="border-b border-white/4" aria-hidden>
                    {Array.from({ length: columns }, (_, j) => (
                        <td key={j} className="px-4 py-4">
                            <div className="h-3.5 animate-pulse rounded-full bg-white/6" style={{ width: j === columns - 1 ? 16 : `${55 + ((i + j) % 3) * 15}%` }} />
                        </td>
                    ))}
                </tr>
            ))}
        </>
    )
}

function Modal({ onClose, labelledBy, children }: { onClose: () => void; labelledBy: string; children: React.ReactNode }) {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [onClose])

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                className="pop-in relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl shadow-black/60"
            >
                {children}
            </div>
        </div>
    )
}

function CloseButton({ onClick }: { onClick: () => void }) {
    return (
        <button onClick={onClick} aria-label="Close" className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-white/6 hover:text-white">
            <svg aria-hidden className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
    )
}

function TrashIcon() {
    return (
        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
    )
}
