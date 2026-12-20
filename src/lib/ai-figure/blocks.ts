import type { FigureTurn } from './types'

export type FigureBlockFields = {
    id?: string
    title?: string | null
    alt?: string | null
    caption?: string | null
    turns?: FigureTurn[] | null
    draft?: string | null
    figure?: number | string | { id: number | string } | null
}

type LexicalNode = { type?: string; fields?: FigureBlockFields & { blockType?: string }; children?: LexicalNode[] }

/** Returns the live `fields` objects of every aiFigure block, so callers can mutate them in place. */
export function findFigureBlocks(content: unknown): FigureBlockFields[] {
    const found: FigureBlockFields[] = []
    const visit = (node: LexicalNode | undefined) => {
        if (!node) return
        if (node.type === 'block' && node.fields?.blockType === 'aiFigure') found.push(node.fields)
        node.children?.forEach(visit)
    }
    visit((content as { root?: LexicalNode } | null | undefined)?.root)
    return found
}

/** A relationship value is an id, or the populated document. */
export function figureRef(figure: FigureBlockFields['figure']): number | string | null {
    if (figure == null) return null
    return typeof figure === 'object' ? figure.id : figure
}
