'use client'

import { useField } from '@payloadcms/ui'
import type { JSONFieldClientComponent } from 'payload'
import React from 'react'

import type { FigureTurn } from '@/lib/ai-figure/types'

import { FigureEditor } from './FigureEditor'

/** The library's own edit page; posts edit figures inline through FigureForm. */
export const GeneratorField: JSONFieldClientComponent = ({ path }) => {
    const { value, setValue } = useField<FigureTurn[]>({ path })
    const links = useField<unknown[]>({ path: path.replace(/turns$/, 'usedBy') }).value?.length ?? 0

    // The unsent instruction lives in the sibling `draft` field so it persists like alt.
    const { value: draft, setValue: setDraft } = useField<string>({ path: path.replace(/turns$/, 'draft') })
    const language = useField<number | string | { id: number | string } | null>({
        path: path.replace(/turns$/, 'shapeLanguage'),
    })
    const shapeLanguage = language.value && typeof language.value === 'object' ? language.value.id : (language.value ?? null)

    return (
        <div className="field-type" style={{ display: 'grid', gap: '0.75rem' }}>
            <label className="field-label">Figure</label>
            <FigureEditor
                turns={value ?? []}
                onTurnsChange={setValue}
                instruction={draft ?? ''}
                onInstructionChange={setDraft}
                shapeLanguage={shapeLanguage}
                onShapeLanguageChange={language.setValue}
                links={links}
            />
        </div>
    )
}
