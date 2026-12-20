'use client'

import { useConfig, useField } from '@payloadcms/ui'
import type { RelationshipFieldClientComponent } from 'payload'
import React, { useEffect, useRef, useState } from 'react'

import { basisTurn } from '@/lib/ai-figure/request'
import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureSearchResult } from '@/lib/ai-figure/types'

import { FigureForm, type FigureData } from './FigureForm'
import { IsolatedText } from './IsolatedText'
import { useEventIsolation } from './useEventIsolation'

type Id = number | string

const thumbStyle = { width: 56, height: 56, objectFit: 'contain', background: '#fff', border: '1px solid #ccc' } as const

export const FigurePicker: RelationshipFieldClientComponent = ({ path }) => {
    const { value, setValue } = useField<Id | { id: Id } | null>({ path })
    const {
        config: {
            routes: { api },
        },
    } = useConfig()

    const figureId = value && typeof value === 'object' ? value.id : value
    const caption = useField<string>({ path: path.replace(/figure$/, 'caption') })

    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<FigureSearchResult[]>([])
    const [loading, setLoading] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [linked, setLinked] = useState<FigureData | null>(null)
    const [creating, setCreating] = useState(false)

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
                setLinked((await res.json()) as FigureData)
            })
            .catch((e) => {
                if (!controller.signal.aborted) {
                    setLinked(null)
                    setError(e instanceof Error ? e.message : 'The linked figure could not be loaded.')
                }
            })
        return () => controller.abort()
    }, [api, figureId])

    const link = (id: Id) => {
        setValue(id)
        setOpen(false)
        setCreating(false)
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
                    shapeLanguage: result.shapeLanguageId,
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

    return (
        <div ref={rootRef} className="field-type" style={{ display: 'grid', gap: '0.75rem' }}>
            {figureId ? (
                <>
                    <label className="field-label">Linked figure</label>
                    <IsolatedText
                        label="Caption (this post only)"
                        value={caption.value ?? ''}
                        onChange={caption.setValue}
                    />
                    {linked ? (
                        <FigureForm
                            key={figureId}
                            initial={linked}
                            actions={(dirty) => (
                                <button
                                    type="button"
                                    className="btn btn--style-secondary"
                                    onClick={() => (!dirty || window.confirm('Discard unsaved changes to this figure?')) && setValue(null)}
                                >
                                    Unlink
                                </button>
                            )}
                        />
                    ) : (
                        !error && <p>Loading...</p>
                    )}
                </>
            ) : creating ? (
                <FigureForm
                    initial={{}}
                    onSaved={(doc) => link(doc.id)}
                    actions={() => (
                        <button type="button" className="btn btn--style-secondary" onClick={() => setCreating(false)}>
                            Cancel
                        </button>
                    )}
                />
            ) : (
                <>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="button" className="btn btn--style-primary" onClick={() => setCreating(true)}>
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
                    {open && (
                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                            <input
                                ref={inputRef}
                                type="search"
                                defaultValue=""
                                autoFocus
                                placeholder="Search by title or alt text"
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
