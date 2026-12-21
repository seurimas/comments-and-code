'use client'

import { useConfig } from '@payloadcms/ui'
import React, { useState } from 'react'

import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureTurn } from '@/lib/ai-figure/types'

import { IsolatedText } from './IsolatedText'
import { ShapeLanguageSelect } from './ShapeLanguageSelect'

type Props = {
    turns: FigureTurn[]
    onTurnsChange: (turns: FigureTurn[]) => void
    instruction: string
    onInstructionChange: (instruction: string) => void
    shapeLanguage: number | string | null
    onShapeLanguageChange: (id: number | string | null) => void
    /** Number of posts linking to the figure; history can only be rolled back while this is at most one. */
    links: number
}

/** Preview, instruction box and history controls for one figure; state is owned by the caller. */
export function FigureEditor({
    turns,
    onTurnsChange,
    instruction,
    onInstructionChange,
    shapeLanguage,
    onShapeLanguageChange,
    links,
}: Props) {
    const { api } = useConfig().config.routes
    const canGoBack = links <= 1
    const latest = turns[turns.length - 1]

    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const run = async (history: FigureTurn[], text: string, onSuccess: (turn: FigureTurn) => void) => {
        setBusy(true)
        setError(null)
        try {
            const res = await fetch(`${api}/ai-figure/generate`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ turns: history, instruction: text, shapeLanguage }),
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
            onTurnsChange([...turns, turn])
            onInstructionChange('')
        })

    // Re-runs the latest instruction against the turns before it and replaces that turn.
    const retry = () =>
        latest &&
        run(turns.slice(0, -1), latest.instruction, (turn) => onTurnsChange([...turns.slice(0, -1), turn]))

    return (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
            {latest && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={svgToDataUri(latest.svg)}
                    alt="Latest generation"
                    style={{ maxWidth: '100%', background: '#fff', border: '1px solid #ccc' }}
                />
            )}

            <ShapeLanguageSelect value={shapeLanguage} onChange={onShapeLanguageChange} disabled={busy} />
            <IsolatedText
                multiline
                value={instruction}
                onChange={onInstructionChange}
                placeholder={latest ? 'Describe the change to make' : 'Describe exactly what to draw'}
                disabled={busy}
                label="Instruction"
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
                {turns.length > 1 && (
                    <button
                        type="button"
                        className="btn btn--style-secondary"
                        onClick={() => {
                            onTurnsChange(turns.slice(0, -1))
                            onInstructionChange(latest.instruction)
                        }}
                        disabled={busy || !canGoBack}
                        title={canGoBack ? undefined : 'Linked from several posts'}
                    >
                        Go back one revision
                    </button>
                )}
            </div>
            {error && <p style={{ color: 'var(--theme-error-500)' }}>{error}</p>}
            {!canGoBack && turns.length > 1 && (
                <p>Linked from {links} posts, so earlier revisions cannot be rolled back.</p>
            )}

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
