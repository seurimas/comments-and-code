'use client'

import { useConfig, useDocumentInfo, useField } from '@payloadcms/ui'
import type { RelationshipFieldClientComponent } from 'payload'
import React, { useEffect, useRef, useState } from 'react'

import { basisTurn } from '@/lib/ai-figure/request'
import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureSearchResult, FigureTurn } from '@/lib/ai-figure/types'

import { useEventIsolation } from './useEventIsolation'

type Id = number | string
type LinkedFigure = { title?: string | null; alt: string; caption?: string | null; turns: FigureTurn[] }

const thumbStyle = { width: 56, height: 56, objectFit: 'contain', background: '#fff', border: '1px solid #ccc' } as const

export const FigurePicker: RelationshipFieldClientComponent = ({ path }) => {
    const { value, setValue } = useField<Id | { id: Id } | null>({ path })
    const {
        config: {
            routes: { admin, api },
        },
    } = useConfig()
    const { id: currentPostId } = useDocumentInfo()

    const sibling = (name: string) => path.replace(/figure$/, name)
    const title = useField<string>({ path: sibling('title') })
    const alt = useField<string>({ path: sibling('alt') })
    const caption = useField<string>({ path: sibling('caption') })
    const turns = useField<FigureTurn[]>({ path: sibling('turns') })
    const draft = useField<string>({ path: sibling('draft') })

    const figureId = value && typeof value === 'object' ? value.id : value

    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<FigureSearchResult[]>([])
    const [loading, setLoading] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [linked, setLinked] = useState<LinkedFigure | null>(null)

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
    }, [api, figureId])

    const confirmReplace = () =>
        !turns.value?.length || window.confirm("This replaces the figure currently in this block.")

    const link = async (result: FigureSearchResult) => {
        if (!confirmReplace()) return
        setBusy(true)
        setError(null)
        try {
            let id = result.figureId
            if (result.source === 'post') {
                const res = await fetch(`${api}/ai-figure/share`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ postId: result.postId, blockId: result.blockId }),
                })
                const data = await res.json()
                if (!res.ok) throw new Error(data.error ?? 'Could not link the figure.')
                id = data.figureId as Id
            }
            turns.setValue([])
            setValue(id ?? null)
            setOpen(false)
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not link the figure.')
        } finally {
            setBusy(false)
        }
    }

    const startFrom = (result: FigureSearchResult) => {
        if (!confirmReplace()) return
        setValue(null)
        title.setValue(result.title)
        alt.setValue(result.alt)
        caption.setValue(result.caption ?? '')
        turns.setValue([basisTurn(result.title, result.turns[result.turns.length - 1].svg)])
        draft.setValue('')
        setOpen(false)
    }

    const latest = linked?.turns[linked.turns.length - 1]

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
                    <p>Edits to the shared figure apply to every post that links to it.</p>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <a
                            className="btn btn--style-secondary"
                            href={`${admin}/collections/ai-figures/${figureId}`}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Edit shared figure
                        </a>
                        <button type="button" className="btn btn--style-secondary" onClick={() => setValue(null)}>
                            Unlink
                        </button>
                    </div>
                </>
            ) : (
                <>
                    <div>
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
                                placeholder="Search by title, alt text or caption"
                                aria-label="Search existing figures"
                                style={{ width: '100%' }}
                            />
                            {loading && <p>Searching...</p>}
                            {!loading && !error && results.length === 0 && <p>No figures found.</p>}
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
                                {results.map((result) => {
                                    const latestTurn = result.turns[result.turns.length - 1]
                                    const sameDocument = result.source === 'post' && String(result.postId) === String(currentPostId)
                                    return (
                                        <li
                                            key={result.key}
                                            style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', border: '1px solid var(--theme-elevation-150)', padding: '0.5rem' }}
                                        >
                                            {latestTurn && (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={svgToDataUri(latestTurn.svg)} alt="" style={thumbStyle} />
                                            )}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <strong>{result.title}</strong>{' '}
                                                <small>
                                                    {result.source === 'library' ? 'Shared' : `In post: ${result.postTitle}`}
                                                </small>
                                                <div>{result.alt}</div>
                                                {result.caption && <div>{result.caption}</div>}
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                                                {/* Linking rewrites the source post, which would clash with this open editor. */}
                                                {!sameDocument && (
                                                    <button type="button" className="btn btn--style-primary" disabled={busy} onClick={() => link(result)}>
                                                        Link
                                                    </button>
                                                )}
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
