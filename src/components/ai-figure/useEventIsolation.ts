'use client'

import { useEffect, type RefObject } from 'react'

// Fields live inside the Lexical editor, which listens natively on its root and would
// otherwise swallow these events (select all, copy, paste, typing...) before the input.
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

/**
 * Keeps text-entry events inside `rootRef`. React delegates from above the editor, so the stopped
 * events never reach React handlers; read values with native listeners instead.
 */
export function useEventIsolation(rootRef: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const root = rootRef.current
        if (!root) return
        const stop = (e: Event) => e.stopPropagation()
        for (const type of ISOLATED_EVENTS) root.addEventListener(type, stop)
        return () => {
            for (const type of ISOLATED_EVENTS) root.removeEventListener(type, stop)
        }
    }, [rootRef])
}
