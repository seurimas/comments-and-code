'use client'

import { useConfig } from '@payloadcms/ui'
import React, { useState, type ReactNode } from 'react'

import type { FigureTurn } from '@/lib/ai-figure/types'

import { FigureEditor } from './FigureEditor'
import { IsolatedText } from './IsolatedText'

type Id = number | string

export type FigureData = {
    id?: Id
    title?: string | null
    alt?: string | null
    shapeLanguage?: Id | { id: Id } | null
    turns?: FigureTurn[] | null
    usedBy?: unknown[] | null
}

type Props = {
    /** Starting values; the form keeps its own copy, so remount (via `key`) to reset it. */
    initial: FigureData
    /** Called with the saved document after a successful create or update. */
    onSaved?: (doc: FigureData & { id: Id }) => void
    /** Extra buttons next to Save; `dirty` is true while there are unsaved edits. */
    actions?: (dirty: boolean) => ReactNode
}

const errorMessage = (data: { errors?: { message?: string; data?: { errors?: { message?: string }[] } }[] }) =>
    data.errors?.[0]?.data?.errors?.[0]?.message ?? data.errors?.[0]?.message

/** Edits one library figure in place: creates it when `initial` has no id, otherwise updates it. */
export function FigureForm({ initial, onSaved, actions }: Props) {
    const { api } = useConfig().config.routes

    const [title, setTitle] = useState(initial.title ?? '')
    const [alt, setAlt] = useState(initial.alt ?? '')
    const [shapeLanguage, setShapeLanguage] = useState<Id | null>(
        initial.shapeLanguage && typeof initial.shapeLanguage === 'object'
            ? initial.shapeLanguage.id
            : (initial.shapeLanguage ?? null),
    )
    const [turns, setTurns] = useState<FigureTurn[]>(initial.turns ?? [])
    const [instruction, setInstruction] = useState('')
    const [links, setLinks] = useState(initial.usedBy?.length ?? 0)

    const snapshot = () => JSON.stringify({ title, alt, shapeLanguage, turns })
    const [saved, setSaved] = useState(snapshot)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const dirty = snapshot() !== saved || !initial.id

    const save = async () => {
        if (!alt.trim()) return setError('Alt text is required.')
        if (!turns.length) return setError('Generate at least one image.')

        setSaving(true)
        setError(null)
        try {
            const res = await fetch(`${api}/ai-figures${initial.id ? `/${initial.id}` : ''}`, {
                method: initial.id ? 'PATCH' : 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, alt, shapeLanguage, turns }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(errorMessage(data) ?? 'Could not save the figure.')
            const doc = data.doc as FigureData & { id: Id }
            setSaved(snapshot())
            setLinks(doc.usedBy?.length ?? 0)
            onSaved?.(doc)
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not save the figure.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
            <IsolatedText label="Title" value={title} onChange={setTitle} placeholder="Used to find this figure again" />
            <IsolatedText label="Alt text" value={alt} onChange={setAlt} />
            <FigureEditor
                turns={turns}
                onTurnsChange={setTurns}
                instruction={instruction}
                onInstructionChange={setInstruction}
                shapeLanguage={shapeLanguage}
                onShapeLanguageChange={setShapeLanguage}
                links={links}
            />
            {links > 1 && <p>Linked from {links} posts. Saving changes the figure in all of them.</p>}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button type="button" className="btn btn--style-primary" onClick={save} disabled={saving || !dirty}>
                    {saving ? 'Saving...' : initial.id ? 'Save figure' : 'Create figure'}
                </button>
                {actions?.(dirty)}
                {initial.id && !dirty && <small>Saved</small>}
            </div>
            {error && <p style={{ color: 'var(--theme-error-500)' }}>{error}</p>}
        </div>
    )
}
