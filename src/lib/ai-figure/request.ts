import type { FigureTurn, ShapeLanguageEntry } from './types'

export const SYSTEM_PROMPT = `You produce one standalone SVG image.

Output rules:
- Reply with the SVG markup only: start with <svg and end with </svg>. No prose, no code fences.
- Include a viewBox. Use only basic shapes, paths, gradients and text.
- No scripts, no event handlers, no external references, no foreignObject.

Fidelity rules:
- Draw only what the instructions ask for. Do not add elements, labels, text, backgrounds or decoration that were not requested.
- Do not infer a purpose, theme or context for the image. If an instruction is ambiguous, take the simplest literal reading.
- When a Shape language is given, apply it to everything you draw so figures stay visually consistent.
- When a Current SVG is given, apply the New instruction to it and leave everything else unchanged.`

/** Pure and deterministic: the published history plus this template reproduces the request exactly. */
export function buildRequest(
    previous: Pick<FigureTurn, 'instruction' | 'svg'>[],
    instruction: string,
    shapeLanguage: ShapeLanguageEntry[] = [],
): string {
    const style = shapeLanguage.length
        ? ['Shape language:', ...shapeLanguage.map(({ key, value }) => `${key}: ${value}`), '']
        : []

    if (previous.length === 0) {
        return [...style, 'New instruction:', instruction].join('\n')
    }

    const earlier = previous.map((turn, i) => `${i + 1}. ${turn.instruction}`).join('\n')
    const current = previous[previous.length - 1].svg

    return [
        ...style,
        'Earlier instructions, oldest first:',
        earlier,
        '',
        'Current SVG:',
        current,
        '',
        'New instruction:',
        instruction,
    ].join('\n')
}

/** The only history item carried over when a figure is used as a basis; no model was called for it. */
export function basisTurn(name: string, svg: string): FigureTurn {
    return {
        id: crypto.randomUUID(),
        instruction: `Starting from an existing image, ${name}`,
        request: '',
        systemPrompt: '',
        response: '',
        svg,
        provider: '',
        model: '',
        createdAt: new Date().toISOString(),
    }
}
