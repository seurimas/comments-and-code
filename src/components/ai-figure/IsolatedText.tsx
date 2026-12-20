'use client'

import React, { useEffect, useRef } from 'react'

type Props = {
    value: string
    onChange: (value: string) => void
    label?: string
    multiline?: boolean
    rows?: number
    placeholder?: string
    disabled?: boolean
}

/** Text entry that works inside the Lexical editor: values are read with native listeners (see useEventIsolation). */
export function IsolatedText({ value, onChange, label, multiline, rows = 3, placeholder, disabled }: Props) {
    const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
    const onChangeRef = useRef(onChange)
    onChangeRef.current = onChange

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const onInput = () => onChangeRef.current(el.value)
        // Enter would otherwise submit the surrounding Payload form.
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Enter' && !multiline) e.preventDefault()
        }
        el.addEventListener('input', onInput)
        el.addEventListener('keydown', onKeyDown)
        return () => {
            el.removeEventListener('input', onInput)
            el.removeEventListener('keydown', onKeyDown)
        }
    }, [multiline])

    useEffect(() => {
        if (ref.current && ref.current.value !== value) ref.current.value = value
    }, [value])

    const common = { defaultValue: '', placeholder, disabled, 'aria-label': label, style: { width: '100%' } }

    return (
        <div style={{ display: 'grid', gap: '0.25rem' }}>
            {label && <label className="field-label">{label}</label>}
            {multiline ? (
                <textarea ref={ref} rows={rows} {...common} />
            ) : (
                <input ref={ref} type="text" {...common} />
            )}
        </div>
    )
}
