import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import type { CollectionConfig } from 'payload'

import { AiFigure } from '@/blocks/AiFigure'

const slugify = (value: string) =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')

export const Posts: CollectionConfig = {
    slug: 'posts',
    admin: { useAsTitle: 'title' },
    access: {
        read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    },
    versions: { drafts: { autosave: { interval: 2000 } } },
    fields: [
        { name: 'title', type: 'text', required: true },
        {
            name: 'slug',
            type: 'text',
            unique: true,
            index: true,
            admin: { position: 'sidebar' },
            hooks: {
                beforeValidate: [({ value, data }) => value || (data?.title ? slugify(data.title) : value)],
            },
        },
        { name: 'publishedAt', type: 'date', admin: { position: 'sidebar' } },
        {
            name: 'content',
            type: 'richText',
            editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                    ...defaultFeatures,
                    BlocksFeature({ blocks: [AiFigure] }),
                ],
            }),
        },
    ],
}
