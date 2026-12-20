'use client'

import { useConfig, useField } from '@payloadcms/ui'
import type { JSONFieldClientComponent } from 'payload'
import React, { useEffect, useRef, useState } from 'react'

import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureTurn } from '@/lib/ai-figure/types'

// The field lives inside the Lexical editor, which listens natively on its root and would
// otherwise swallow these events (select all, copy, paste, typing...) before the textarea.
const ISOLATED_EVENTS = [
    'keydown',
    'keyup',
    'keypress',
    'beforeinput',
    'input',
    'copy',
    'cut',
    'paste',
    'compositionstart',
    'compositionupdate',
    'compositionend',
] as const

export const GeneratorField: JSONFieldClientComponent = ({ path }) => {
    const { value, setValue } = useField<FigureTurn[]>({ path })
    const {
        config: {
            routes: { api },
        },
    } = useConfig()

    const turns = value ?? []
    const latest = turns[turns.length - 1]

    // The unsent instruction lives in the sibling `draft` field so it persists like alt and caption.
    const { value: draft, setValue: setDraft } = useField<string>({
        path: path.replace(/turns$/, 'draft'),
    })
    const instruction = draft ?? ''

    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const setDraftRef = useRef(setDraft)
    setDraftRef.current = setDraft

    useEffect(() => {
        const root = rootRef.current
        const textarea = textareaRef.current
        if (!root || !textarea) return
        const stop = (e: Event) => e.stopPropagation()
        // React delegates from above the editor, so the stopped input event never reaches onChange.
        const sync = () => setDraftRef.current(textarea.value)
        textarea.addEventListener('input', sync)
        for (const type of ISOLATED_EVENTS) root.addEventListener(type, stop)
        return () => {
            textarea.removeEventListener('input', sync)
            for (const type of ISOLATED_EVENTS) root.removeEventListener(type, stop)
        }
    }, [])

    // Restores the text once the saved form state arrives (e.g. after a refresh).
    useEffect(() => {
        const textarea = textareaRef.current
        if (textarea && textarea.value !== instruction) textarea.value = instruction
    }, [instruction])

    const run = async (history: FigureTurn[], text: string, onSuccess: (turn: FigureTurn) => void) => {
        setBusy(true)
        setError(null)
        try {
            const res = await fetch(`${api}/ai-figure/generate`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ turns: history, instruction: text }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error ?? 'Generation failed.')
            onSuccess(data as FigureTurn)
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Generation failed.')
        } finally {
            setBusy(false)
        }
    }

    const generate = () =>
        run(turns, instruction, (turn) => {
            setValue([...turns, turn])
            setDraft('')
        })

    // Re-runs the latest instruction against the turns before it and replaces that turn.
    const retry = () =>
        latest &&
        run(turns.slice(0, -1), latest.instruction, (turn) => setValue([...turns.slice(0, -1), turn]))

    return (
        <div ref={rootRef} className="field-type" style={{ display: 'grid', gap: '0.75rem' }}>
            <label className="field-label">Figure</label>

            {latest && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={svgToDataUri(latest.svg)}
                    alt="Latest generation"
                    style={{ maxWidth: '100%', background: '#fff', border: '1px solid #ccc' }}
                />
            )}

            <textarea
                ref={textareaRef}
                defaultValue=""
                rows={3}
                placeholder={latest ? 'Describe the change to make' : 'Describe exactly what to draw'}
                disabled={busy}
                style={{ width: '100%' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn--style-primary" onClick={generate} disabled={busy || !instruction.trim()}>
                    {busy ? 'Generating...' : latest ? 'Revise' : 'Generate'}
                </button>
                {latest && (
                    <button type="button" className="btn btn--style-secondary" onClick={retry} disabled={busy}>
                        Retry last
                    </button>
                )}
            </div>
            {error && <p style={{ color: 'var(--theme-error-500)' }}>{error}</p>}

            {turns.length > 0 && (
                <ol style={{ paddingLeft: '1.25rem' }}>
                    {turns.map((turn) => (
                        <li key={turn.id}>{turn.instruction}</li>
                    ))}
                </ol>
            )}
        </div>
    )
}
