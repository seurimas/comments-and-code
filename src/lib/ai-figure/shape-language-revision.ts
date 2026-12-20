import type { ShapeLanguageChange, ShapeLanguageEntry } from './types'

export const REVISION_SYSTEM_PROMPT = `You maintain a shape language: an ordered list of key/value pairs that describe the visual conventions shared by a set of SVG figures (colors, stroke widths, corner radii, spacing, and so on).

You receive the current shape language as JSON, the SVG of one figure, and an instruction. Revise the shape language as the instruction asks.

Output rules:
- Reply with JSON only, no prose, no code fences: {"changes":[{"op":"set","key":"...","value":"..."},{"op":"delete","key":"..."}]}
- "set" adds a new key or replaces the value of an existing key. "delete" removes an existing key.
- Change only what the instruction asks. Do not touch other keys.
- Values are plain text that will be pasted into prompts for an image-generating model, so state exact values taken from the SVG (hex colors, numbers) together with any usage guidance the instruction asks for.
- If nothing should change, reply {"changes":[]}.`

export function buildRevisionRequest(entries: ShapeLanguageEntry[], svg: string, instruction: string): string {
    return [
        'Current shape language:',
        JSON.stringify(entries, null, 2),
        '',
        'Figure SVG:',
        svg,
        '',
        'Instruction:',
        instruction,
    ].join('\n')
}

/** Reads the model's reply, keeping only changes that would alter `current`. */
export function parseChanges(text: string, current: ShapeLanguageEntry[]): ShapeLanguageChange[] {
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start < 0 || end < start) throw new Error('The model did not return any changes.')

    let raw: { changes?: unknown }
    try {
        raw = JSON.parse(text.slice(start, end + 1))
    } catch {
        throw new Error('The model returned malformed changes.')
    }
    if (!Array.isArray(raw.changes)) throw new Error('The model returned malformed changes.')

    const values = new Map(current.map((entry) => [entry.key, entry.value]))
    const changes = new Map<string, ShapeLanguageChange>()
    for (const item of raw.changes as { op?: unknown; key?: unknown; value?: unknown }[]) {
        if (typeof item?.key !== 'string' || !item.key.trim()) continue
        const key = item.key.trim()
        changes.delete(key)
        if (item.op === 'delete' && values.has(key)) {
            changes.set(key, { op: 'delete', key })
        } else if (item.op === 'set' && typeof item.value === 'string' && values.get(key) !== item.value) {
            changes.set(key, { op: 'set', key, value: item.value })
        }
    }
    return [...changes.values()]
}

export function applyChange(entries: ShapeLanguageEntry[], change: ShapeLanguageChange): ShapeLanguageEntry[] {
    if (change.op === 'delete') return entries.filter((entry) => entry.key !== change.key)
    if (entries.some((entry) => entry.key === change.key)) {
        return entries.map((entry) => (entry.key === change.key ? { ...entry, value: change.value } : entry))
    }
    return [...entries, { key: change.key, value: change.value }]
}
