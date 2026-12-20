import type { Endpoint } from 'payload'

import { figureRef, findFigureBlocks } from '@/lib/ai-figure/blocks'
import type { FigureSearchResult, FigureTurn } from '@/lib/ai-figure/types'

const LIMIT = 8

export const searchFigures: Endpoint = {
    path: '/ai-figure/search',
    method: 'get',
    handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

        const q = (req.searchParams.get('q') ?? '').trim()
        const needle = q.toLowerCase()
        const matches = (...values: (string | null | undefined)[]) =>
            !needle || values.some((value) => value?.toLowerCase().includes(needle))

        const library = await req.payload.find({
            collection: 'ai-figures',
            depth: 0,
            limit: LIMIT,
            sort: '-updatedAt',
            where: q
                ? { or: [{ title: { like: q } }, { alt: { like: q } }, { caption: { like: q } }] }
                : undefined,
        })

        const results: FigureSearchResult[] = library.docs.map((doc) => ({
            key: `library:${doc.id}`,
            source: 'library',
            figureId: doc.id,
            title: doc.title ?? doc.alt,
            alt: doc.alt,
            caption: doc.caption,
            turns: doc.turns as FigureTurn[],
        }))

        // Figures not yet shared still live inside their post's content; draft: true reads the latest version.
        const posts = await req.payload.find({
            collection: 'posts',
            depth: 0,
            draft: true,
            pagination: false,
            select: { title: true, content: true },
        })

        for (const post of posts.docs) {
            for (const block of findFigureBlocks(post.content)) {
                if (figureRef(block.figure) !== null || !block.id || !block.turns?.length) continue
                if (!matches(block.title, block.alt, block.caption)) continue
                results.push({
                    key: `post:${post.id}:${block.id}`,
                    source: 'post',
                    postId: post.id,
                    blockId: block.id,
                    postTitle: post.title,
                    title: block.title || block.alt || 'Untitled figure',
                    alt: block.alt ?? '',
                    caption: block.caption,
                    turns: block.turns,
                })
            }
        }

        return Response.json(results.slice(0, LIMIT))
    },
}

/** Moves an inline figure into the library and swaps the source block for a link, so both posts share it. */
export const shareFigure: Endpoint = {
    path: '/ai-figure/share',
    method: 'post',
    handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

        const body = (await req.json?.()) as { postId?: number | string; blockId?: string } | undefined
        if (!body?.postId || !body.blockId) {
            return Response.json({ error: 'postId and blockId are required.' }, { status: 400 })
        }

        try {
            const post = await req.payload.findByID({
                collection: 'posts',
                id: body.postId,
                depth: 0,
                draft: true,
            })
            const block = findFigureBlocks(post.content).find(
                (b) => b.id === body.blockId && figureRef(b.figure) === null,
            )
            if (!block?.turns?.length) {
                return Response.json({ error: 'That figure no longer exists.' }, { status: 404 })
            }

            const figure = await req.payload.create({
                collection: 'ai-figures',
                data: {
                    title: block.title || block.alt || post.title,
                    alt: block.alt ?? '',
                    caption: block.caption,
                    turns: block.turns,
                },
            })

            const linked = block as Record<string, unknown>
            for (const key of ['title', 'alt', 'caption', 'turns', 'draft']) delete linked[key]
            linked.figure = figure.id

            await req.payload.update({
                collection: 'posts',
                id: body.postId,
                data: { content: post.content },
                draft: true,
            })

            return Response.json({ figureId: figure.id })
        } catch (error) {
            req.payload.logger.error(error)
            return Response.json({ error: 'Could not share the figure.' }, { status: 500 })
        }
    },
}
