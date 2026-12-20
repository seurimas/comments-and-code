/** One generation step. Everything the model saw and returned is stored, so the log is replayable. */
export type FigureTurn = {
    id: string
    /** What the author typed. */
    instruction: string
    /** The exact user message sent to the model. */
    request: string
    /** The effective system prompt reported by the agent session. */
    systemPrompt: string
    /** Raw model output, before SVG extraction. */
    response: string
    svg: string
    provider: string
    model: string
    createdAt: string
}

export type AiFigureFields = {
    alt: string
    caption?: string | null
    turns: FigureTurn[]
}

/** A figure offered by the search: a shared library entry, or an inline figure inside a post. */
export type FigureSearchResult = {
    key: string
    source: 'library' | 'post'
    /** Library figures only. */
    figureId?: number | string
    /** Inline figures only. */
    postId?: number | string
    blockId?: string
    postTitle?: string
    title: string
    alt: string
    caption?: string | null
    turns: FigureTurn[]
}
