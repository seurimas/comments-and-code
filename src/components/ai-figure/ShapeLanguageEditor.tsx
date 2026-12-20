'use client'

import { useConfig, useField } from '@payloadcms/ui'
import type { JSONFieldClientComponent } from 'payload'
import React, { useEffect, useState, type ReactNode } from 'react'

import { applyChange } from '@/lib/ai-figure/shape-language-revision'
import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureSearchResult, ShapeLanguageChange, ShapeLanguageEntry } from '@/lib/ai-figure/types'

const ROW = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr) auto', gap: '0.5rem', alignItems: 'start' } as const
const ADDED = 'var(--theme-success-100)'
const REMOVED = 'var(--theme-error-100)'
const struck = { textDecoration: 'line-through', color: 'var(--theme-error-500)' } as const

const thumbStyle = { width: 56, height: 56, objectFit: 'contain', background: '#fff', border: '1px solid #ccc' } as const

/** Key/value editor for a shape language, with an AI section whose proposed changes appear as a diff over the rows. */
export const ShapeLanguageEditor: JSONFieldClientComponent = ({ path }) => {
    const { value, setValue } = useField<ShapeLanguageEntry[]>({ path })
    const { api } = useConfig().config.routes
    const entries = Array.isArray(value) ? value : []

    const [changes, setChanges] = useState<ShapeLanguageChange[]>([])
    const [figure, setFigure] = useState<FigureSearchResult | null>(null)
    const [prompt, setPrompt] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [notice, setNotice] = useState<string | null>(null)

    const [query, setQuery] = useState('')
    const [results, setResults] = useState<FigureSearchResult[]>([])
    const [searching, setSearching] = useState(false)

    useEffect(() => {
        if (figure) return
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setSearching(true)
            try {
                const res = await fetch(`${api}/ai-figure/search?q=${encodeURIComponent(query)}`, {
                    credentials: 'include',
                    signal: controller.signal,
                })
                if (res.ok) setResults((await res.json()) as FigureSearchResult[])
            } catch {
                // Aborted or offline; the list simply stays as it was.
            } finally {
                if (!controller.signal.aborted) setSearching(false)
            }
        }, 250)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [api, query, figure])

    const edit = (index: number, patch: Partial<ShapeLanguageEntry>) =>
        setValue(entries.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)))

    const dismiss = (change: ShapeLanguageChange) => setChanges((all) => all.filter((c) => c.key !== change.key))
    const accept = (change: ShapeLanguageChange) => {
        setValue(applyChange(entries, change))
        dismiss(change)
    }

    const revise = async () => {
        if (!figure) return
        setBusy(true)
        setError(null)
        setNotice(null)
        try {
            const res = await fetch(`${api}/shape-language/revise`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ entries, figureId: figure.figureId, prompt }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error ?? 'Revision failed.')
            setChanges(data.changes as ShapeLanguageChange[])
            if (!data.changes.length) setNotice('The model proposed no changes.')
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Revision failed.')
        } finally {
            setBusy(false)
        }
    }

    const decision = (change: ShapeLanguageChange) => (
        <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button type="button" className="btn btn--style-primary btn--size-small" aria-label={`Accept change to ${change.key}`} title="Accept" onClick={() => accept(change)}>
                ✓
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-small" aria-label={`Reject change to ${change.key}`} title="Reject" onClick={() => dismiss(change)}>
                ✕
            </button>
        </div>
    )

    const diffRow = (key: string, background: string, cells: ReactNode, change: ShapeLanguageChange) => (
        <div key={key} style={{ ...ROW, background, padding: '0.25rem', borderRadius: 4 }}>
            {cells}
            {decision(change)}
        </div>
    )

    const existingKeys = new Set(entries.map((entry) => entry.key))
    const added = changes.filter((change): change is Extract<ShapeLanguageChange, { op: 'set' }> => change.op === 'set' && !existingKeys.has(change.key))

    return (
        <div className="field-type" style={{ display: 'grid', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
                <label className="field-label">Entries</label>
                {entries.map((entry, index) => {
                    const change = changes.find((c) => c.key === entry.key)
                    if (change?.op === 'delete') {
                        return diffRow(
                            `${index}`,
                            REMOVED,
                            <>
                                <span style={struck}>{entry.key}</span>
                                <span style={struck}>{entry.value}</span>
                            </>,
                            change,
                        )
                    }
                    if (change?.op === 'set') {
                        return diffRow(
                            `${index}`,
                            ADDED,
                            <>
                                <span>{entry.key}</span>
                                <span>
                                    <span style={{ ...struck, display: 'block' }}>{entry.value}</span>
                                    <span>{change.value}</span>
                                </span>
                            </>,
                            change,
                        )
                    }
                    return (
                        <div key={index} style={ROW}>
                            <input type="text" aria-label="Key" value={entry.key} onChange={(e) => edit(index, { key: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
                            <textarea aria-label="Value" rows={1} value={entry.value} onChange={(e) => edit(index, { value: e.target.value })} />
                            <button type="button" className="btn btn--style-secondary btn--size-small" aria-label={`Remove ${entry.key || 'entry'}`} onClick={() => setValue(entries.filter((_, i) => i !== index))}>
                                Remove
                            </button>
                        </div>
                    )
                })}
                {added.map((change) =>
                    diffRow(
                        `added:${change.key}`,
                        ADDED,
                        <>
                            <span>{change.key}</span>
                            <span>{change.value}</span>
                        </>,
                        change,
                    ),
                )}
                <div>
                    <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => setValue([...entries, { key: '', value: '' }])}>
                        Add entry
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gap: '0.75rem', border: '1px solid var(--theme-elevation-150)', padding: '1rem' }}>
                <label className="field-label">Revise with AI</label>

                {figure ? (
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={svgToDataUri(figure.turns[figure.turns.length - 1].svg)} alt="" style={thumbStyle} />
                        <strong style={{ flex: 1 }}>{figure.title}</strong>
                        <button type="button" className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={() => setFigure(null)}>
                            Change figure
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                            placeholder="Search for an AI figure by title or alt text"
                            aria-label="Search figures"
                        />
                        {searching && <p>Searching...</p>}
                        {!searching && results.length === 0 && <p>No figures found.</p>}
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
                            {results.map((result) => (
                                <li key={result.figureId} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={svgToDataUri(result.turns[result.turns.length - 1].svg)} alt="" style={thumbStyle} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <strong>{result.title}</strong>
                                        <div>{result.alt}</div>
                                    </div>
                                    <button type="button" className="btn btn--style-primary btn--size-small" onClick={() => setFigure(result)}>
                                        Select
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <textarea
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe how the shape language should change based on this figure"
                    aria-label="Prompt"
                    disabled={busy}
                />
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button type="button" className="btn btn--style-primary" onClick={revise} disabled={busy || !figure || !prompt.trim()}>
                        {busy ? 'Revising...' : 'Propose changes'}
                    </button>
                    {changes.length > 0 && <small>{changes.length === 1 ? '1 change' : `${changes.length} changes`} to review above</small>}
                </div>
                {notice && <p>{notice}</p>}
                {error && <p style={{ color: 'var(--theme-error-500)' }}>{error}</p>}
            </div>
        </div>
    )
}
