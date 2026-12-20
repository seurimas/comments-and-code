'use client'

import { useConfig } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

type Id = number | string
type Language = { id: Id; name: string; isDefault?: boolean | null }

type Props = {
    value: Id | null
    onChange: (value: Id | null) => void
    disabled?: boolean
}

/** Picks a shape language; an unset value is filled with the default one once the list loads. */
export function ShapeLanguageSelect({ value, onChange, disabled }: Props) {
    const { api } = useConfig().config.routes
    const [languages, setLanguages] = useState<Language[]>([])

    useEffect(() => {
        const controller = new AbortController()
        fetch(`${api}/shape-languages?limit=100&depth=0&sort=name`, {
            credentials: 'include',
            signal: controller.signal,
        })
            .then(async (res) => res.ok && setLanguages(((await res.json()) as { docs: Language[] }).docs))
            .catch(() => {})
        return () => controller.abort()
    }, [api])

    useEffect(() => {
        if (value) return
        const fallback = languages.find((language) => language.isDefault)
        if (fallback) onChange(fallback.id)
    }, [languages, value, onChange])

    return (
        <div style={{ display: 'grid', gap: '0.25rem' }}>
            <label className="field-label">Shape language</label>
            <select
                aria-label="Shape language"
                value={value ?? ''}
                disabled={disabled}
                onChange={(e) => onChange(e.target.value || null)}
                style={{ width: '100%' }}
            >
                {!value && <option value="" />}
                {languages.map((language) => (
                    <option key={language.id} value={language.id}>
                        {language.name}
                    </option>
                ))}
            </select>
        </div>
    )
}
