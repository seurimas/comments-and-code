import type { Endpoint } from 'payload'

import { buildRequest, SYSTEM_PROMPT } from '@/lib/ai-figure/request'
import { extractSvg } from '@/lib/ai-figure/svg'
import type { FigureTurn, ShapeLanguageEntry } from '@/lib/ai-figure/types'

export const generateFigure: Endpoint = {
    path: '/ai-figure/generate',
    method: 'post',
    handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

        const body = (await req.json?.()) as
            | { turns?: FigureTurn[]; instruction?: string; shapeLanguage?: number | string | null }
            | undefined
        const instruction = body?.instruction?.trim()
        const turns = Array.isArray(body?.turns) ? body.turns : []
        if (!instruction) return Response.json({ error: 'Instruction is required.' }, { status: 400 })

        try {
            // Loaded lazily so the agent SDK stays out of Payload's config-load path.
            const { runPi } = await import('@/lib/ai-figure/pi')

            const language = body?.shapeLanguage
                ? await req.payload.findByID({
                      collection: 'shape-languages',
                      id: body.shapeLanguage,
                      depth: 0,
                      disableErrors: true,
                  })
                : null

            const request = buildRequest(turns, instruction, (language?.entries ?? []) as ShapeLanguageEntry[])
            const result = await runPi(SYSTEM_PROMPT, request)

            const turn: FigureTurn = {
                id: crypto.randomUUID(),
                instruction,
                request,
                systemPrompt: result.systemPrompt,
                response: result.text,
                svg: extractSvg(result.text),
                provider: result.provider,
                model: result.model,
                createdAt: new Date().toISOString(),
            }
            return Response.json(turn)
        } catch (error) {
            req.payload.logger.error(error)
            const message = error instanceof Error ? error.message : 'Generation failed.'
            return Response.json({ error: message }, { status: 502 })
        }
    },
}
