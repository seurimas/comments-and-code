import type { PayloadRequest } from 'payload'

import { figureRef, findFigureBlocks } from './blocks'

/** Makes each figure's `usedBy` match the figures `content` links to; pass null content when the post is gone. */
export async function syncFigureLinks(req: PayloadRequest, postId: number | string, content: unknown) {
    const wanted = new Set(
        findFigureBlocks(content)
            .map((block) => figureRef(block.figure))
            .filter((id) => id !== null)
            .map(String),
    )

    const current = await req.payload.find({
        collection: 'ai-figures',
        depth: 0,
        pagination: false,
        req,
        where: { usedBy: { equals: postId } },
    })

    const setUsedBy = (id: number | string, usedBy: (number | string)[]) =>
        req.payload.update({ collection: 'ai-figures', id, data: { usedBy: usedBy as number[] }, depth: 0, req })

    const linked = new Set<string>()
    for (const doc of current.docs) {
        linked.add(String(doc.id))
        if (!wanted.has(String(doc.id))) {
            await setUsedBy(doc.id, (doc.usedBy ?? []).filter((id) => String(id) !== String(postId)) as (number | string)[])
        }
    }

    for (const id of wanted) {
        if (linked.has(id)) continue
        const figure = await req.payload.findByID({ collection: 'ai-figures', id, depth: 0, req, disableErrors: true })
        if (figure) await setUsedBy(figure.id, [...((figure.usedBy ?? []) as (number | string)[]), postId])
    }
}
