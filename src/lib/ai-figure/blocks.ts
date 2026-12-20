export type FigureBlockFields = {
    caption?: string | null
    figure?: number | string | { id: number | string } | null
}

type LexicalNode = { type?: string; fields?: FigureBlockFields & { blockType?: string }; children?: LexicalNode[] }

/** Returns the `fields` of every aiFigure block. */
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
