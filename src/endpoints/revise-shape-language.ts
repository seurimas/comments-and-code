import type { Endpoint } from 'payload'

import {
    buildRevisionRequest,
    parseChanges,
    REVISION_SYSTEM_PROMPT,
} from '@/lib/ai-figure/shape-language-revision'
import type { FigureTurn, ShapeLanguageEntry } from '@/lib/ai-figure/types'

export const reviseShapeLanguage: Endpoint = {
    path: '/shape-language/revise',
    method: 'post',
    handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

        const body = (await req.json?.()) as
            | { entries?: ShapeLanguageEntry[]; figureId?: number | string; prompt?: string }
            | undefined
        const prompt = body?.prompt?.trim()
        const entries = Array.isArray(body?.entries) ? body.entries : []
        if (!prompt) return Response.json({ error: 'A prompt is required.' }, { status: 400 })
        if (!body?.figureId) return Response.json({ error: 'Select a figure.' }, { status: 400 })

        try {
            const figure = await req.payload.findByID({
                collection: 'ai-figures',
                id: body.figureId,
                depth: 0,
                disableErrors: true,
            })
            const turns = (figure?.turns ?? []) as FigureTurn[]
            const svg = turns[turns.length - 1]?.svg
            if (!svg) return Response.json({ error: 'The figure has no image.' }, { status: 404 })

            // Loaded lazily so the agent SDK stays out of Payload's config-load path.
            const { runPi } = await import('@/lib/ai-figure/pi')
            const result = await runPi(REVISION_SYSTEM_PROMPT, buildRevisionRequest(entries, svg, prompt))

            return Response.json({ changes: parseChanges(result.text, entries) })
        } catch (error) {
            req.payload.logger.error(error)
            const message = error instanceof Error ? error.message : 'Revision failed.'
            return Response.json({ error: message }, { status: 502 })
        }
    },
}
