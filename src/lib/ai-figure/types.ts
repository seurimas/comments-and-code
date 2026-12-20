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

export type ShapeLanguageEntry = { key: string; value: string }

/** A proposed edit to a shape language, keyed by entry. */
export type ShapeLanguageChange = { op: 'set'; key: string; value: string } | { op: 'delete'; key: string }

/** A library figure offered by the search. */
export type FigureSearchResult = {
    figureId: number | string
    shapeLanguageId: number | string | null
    /** Number of posts linking to it. */
    uses: number
    title: string
    alt: string
    turns: FigureTurn[]
}
