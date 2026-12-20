'use client'

import { useConfig, useDocumentDrawer, useField } from '@payloadcms/ui'
import type { RelationshipFieldClientComponent } from 'payload'
import React, { useEffect, useRef, useState } from 'react'

import { basisTurn } from '@/lib/ai-figure/request'
import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureSearchResult, FigureTurn } from '@/lib/ai-figure/types'

import { useEventIsolation } from './useEventIsolation'

type Id = number | string
type LinkedFigure = {
    title?: string | null
    alt: string
    caption?: string | null
    turns: FigureTurn[]
    usedBy?: unknown[] | null
}

const thumbStyle = { width: 56, height: 56, objectFit: 'contain', background: '#fff', border: '1px solid #ccc' } as const

export const FigurePicker: RelationshipFieldClientComponent = ({ path }) => {
    const { value, setValue } = useField<Id | { id: Id } | null>({ path })
    const {
        config: {
            routes: { api },
        },
    } = useConfig()

    const figureId = value && typeof value === 'object' ? value.id : value

    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<FigureSearchResult[]>([])
    const [loading, setLoading] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [linked, setLinked] = useState<LinkedFigure | null>(null)
    const [reloads, setReloads] = useState(0)

    const [CreateDrawer, , createDrawer] = useDocumentDrawer({ collectionSlug: 'ai-figures' })
    const [EditDrawer, , editDrawer] = useDocumentDrawer({ collectionSlug: 'ai-figures', id: (figureId ?? undefined) as number | undefined })

    const rootRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    useEventIsolation(rootRef)

    const searching = open && !figureId

    useEffect(() => {
        const input = inputRef.current
        if (!searching || !input) return
        const onInput = () => setQuery(input.value)
        // Enter would otherwise submit the surrounding Payload form.
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Enter') e.preventDefault()
            if (e.key === 'Escape') setOpen(false)
        }
        input.addEventListener('input', onInput)
        input.addEventListener('keydown', onKeyDown)
        return () => {
            input.removeEventListener('input', onInput)
            input.removeEventListener('keydown', onKeyDown)
        }
    }, [searching])

    useEffect(() => {
        if (!searching) return
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setLoading(true)
            setError(null)
            try {
                const res = await fetch(`${api}/ai-figure/search?q=${encodeURIComponent(query)}`, {
                    credentials: 'include',
                    signal: controller.signal,
                })
                const data = await res.json()
                if (!res.ok) throw new Error(data.error ?? 'Search failed.')
                setResults(data as FigureSearchResult[])
            } catch (e) {
                if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Search failed.')
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 250)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [api, query, searching])

    useEffect(() => {
        if (!figureId) {
            setLinked(null)
            return
        }
        const controller = new AbortController()
        setError(null)
        fetch(`${api}/ai-figures/${figureId}?depth=0`, { credentials: 'include', signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) throw new Error('The linked figure could not be loaded.')
                setLinked((await res.json()) as LinkedFigure)
            })
            .catch((e) => {
                if (!controller.signal.aborted) {
                    setLinked(null)
                    setError(e instanceof Error ? e.message : 'The linked figure could not be loaded.')
                }
            })
        return () => controller.abort()
    }, [api, figureId, reloads])

    const link = (id: Id) => {
        setValue(id)
        setOpen(false)
    }

    // Copies only the latest image into a new figure, so the original keeps its own history.
    const startFrom = async (result: FigureSearchResult) => {
        setBusy(true)
        setError(null)
        try {
            const res = await fetch(`${api}/ai-figures`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: result.title,
                    alt: result.alt,
                    caption: result.caption,
                    turns: [basisTurn(result.title, result.turns[result.turns.length - 1].svg)],
                }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.errors?.[0]?.message ?? 'Could not create the figure.')
            link(data.doc.id as Id)
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not create the figure.')
        } finally {
            setBusy(false)
        }
    }

    const latest = linked?.turns[linked.turns.length - 1]
    const uses = linked?.usedBy?.length ?? 0

    return (
        <div ref={rootRef} className="field-type" style={{ display: 'grid', gap: '0.75rem' }}>
            {figureId ? (
                <>
                    <label className="field-label">Linked figure</label>
                    {latest && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={svgToDataUri(latest.svg)}
                            alt={linked?.alt ?? ''}
                            style={{ maxWidth: '100%', background: '#fff', border: '1px solid #ccc' }}
                        />
                    )}
                    <div>
                        <strong>{linked?.title || linked?.alt}</strong>
                        {linked?.caption && <div>{linked.caption}</div>}
                    </div>
                    {uses > 1 && (
                        <p>Linked from {uses} posts. Edits apply to all of them, and its history cannot be rolled back.</p>
                    )}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="button" className="btn btn--style-secondary" onClick={editDrawer.openDrawer}>
                            Edit figure
                        </button>
                        <button type="button" className="btn btn--style-secondary" onClick={() => setValue(null)}>
                            Unlink
                        </button>
                    </div>
                    <EditDrawer onSave={() => setReloads((n) => n + 1)} />
                </>
            ) : (
                <>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="button" className="btn btn--style-primary" onClick={createDrawer.openDrawer}>
                            Create new figure
                        </button>
                        <button
                            type="button"
                            className="btn btn--style-secondary"
                            aria-expanded={open}
                            onClick={() => setOpen(!open)}
                        >
                            {open ? 'Close search' : 'Reuse an existing figure'}
                        </button>
                    </div>
                    <CreateDrawer
                        onSave={({ doc }) => {
                            link(doc.id as Id)
                            createDrawer.closeDrawer()
                        }}
                    />
                    {open && (
                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                            <input
                                ref={inputRef}
                                type="search"
                                defaultValue=""
                                autoFocus
                                placeholder="Search by title, alt text or caption"
                                aria-label="Search existing figures"
                                style={{ width: '100%' }}
                            />
                            {loading && <p>Searching...</p>}
                            {!loading && !error && results.length === 0 && <p>No figures found.</p>}
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
                                {results.map((result) => {
                                    const latestTurn = result.turns[result.turns.length - 1]
                                    return (
                                        <li
                                            key={result.figureId}
                                            style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', border: '1px solid var(--theme-elevation-150)', padding: '0.5rem' }}
                                        >
                                            {latestTurn && (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={svgToDataUri(latestTurn.svg)} alt="" style={thumbStyle} />
                                            )}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <strong>{result.title}</strong>{' '}
                                                <small>{result.uses === 1 ? 'Used in 1 post' : `Used in ${result.uses} posts`}</small>
                                                <div>{result.alt}</div>
                                                {result.caption && <div>{result.caption}</div>}
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                                                <button type="button" className="btn btn--style-primary" disabled={busy} onClick={() => link(result.figureId)}>
                                                    Link
                                                </button>
                                                <button type="button" className="btn btn--style-secondary" disabled={busy} onClick={() => startFrom(result)}>
                                                    Use as basis
                                                </button>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>
                        </div>
                    )}
                </>
            )}
            {error && <p style={{ color: 'var(--theme-error-500)' }}>{error}</p>}
        </div>
    )
}
