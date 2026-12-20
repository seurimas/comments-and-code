import type { SerializedBlockNode } from '@payloadcms/richtext-lexical'
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { AiFigure } from '@/components/ai-figure/AiFigure'
import type { AiFigureFields } from '@/lib/ai-figure/types'
import config from '@/payload.config'

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
    ...defaultConverters,
    blocks: {
        aiFigure: ({ node }: { node: SerializedBlockNode }) => (
            <AiFigure {...(node.fields as unknown as AiFigureFields)} />
        ),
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

    return (
        <article>
            <h1>{post.title}</h1>
            {post.content && <RichText data={post.content} converters={converters} />}
        </article>
    )
}
