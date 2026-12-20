import type { SerializedBlockNode } from '@payloadcms/richtext-lexical'
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { AiFigure } from '@/components/ai-figure/AiFigure'
import { figureRef, findFigureBlocks, type FigureBlockFields } from '@/lib/ai-figure/blocks'
import type { AiFigureFields } from '@/lib/ai-figure/types'
import config from '@/payload.config'

const makeConverters =
    (shared: Map<string, AiFigureFields>): JSXConvertersFunction =>
    ({ defaultConverters }) => ({
        ...defaultConverters,
        blocks: {
            aiFigure: ({ node }: { node: SerializedBlockNode }) => {
                const fields = node.fields as unknown as FigureBlockFields
                const ref = figureRef(fields.figure)
                const figure = ref === null ? (fields as unknown as AiFigureFields) : shared.get(String(ref))
                return figure ? <AiFigure {...figure} /> : null
            },
        },
    })

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const payload = await getPayload({ config: await config })

    const { docs } = await payload.find({
        collection: 'posts',
        limit: 1,
        where: { slug: { equals: slug }, _status: { equals: 'published' } },
    })
    const post = docs[0]
    if (!post) notFound()

    const linkedIds = findFigureBlocks(post.content)
        .map((block) => figureRef(block.figure))
        .filter((id) => id !== null)
    const library = linkedIds.length
        ? await payload.find({
              collection: 'ai-figures',
              depth: 0,
              pagination: false,
              where: { id: { in: linkedIds } },
          })
        : { docs: [] }
    const shared = new Map(library.docs.map((doc) => [String(doc.id), doc as unknown as AiFigureFields]))

    return (
        <article>
            <h1>{post.title}</h1>
            {post.content && <RichText data={post.content} converters={makeConverters(shared)} />}
        </article>
    )
}
