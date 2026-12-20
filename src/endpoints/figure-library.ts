import type { Endpoint } from 'payload'

import type { FigureSearchResult, FigureTurn } from '@/lib/ai-figure/types'

const LIMIT = 8

export const searchFigures: Endpoint = {
    path: '/ai-figure/search',
    method: 'get',
    handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

        const q = (req.searchParams.get('q') ?? '').trim()

        const library = await req.payload.find({
            collection: 'ai-figures',
            depth: 0,
            limit: LIMIT,
            sort: '-updatedAt',
            where: q
                ? { or: [{ title: { like: q } }, { alt: { like: q } }] }
                : undefined,
        })

        const results: FigureSearchResult[] = library.docs.map((doc) => ({
            figureId: doc.id,
            shapeLanguageId: (doc.shapeLanguage as number | null | undefined) ?? null,
            uses: doc.usedBy?.length ?? 0,
            title: doc.title || doc.alt,
            alt: doc.alt,
            turns: doc.turns as FigureTurn[],
        }))

        return Response.json(results)
    },
}
