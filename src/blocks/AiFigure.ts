import type { Block } from 'payload'

export const AiFigure: Block = {
    slug: 'aiFigure',
    labels: { singular: 'AI figure', plural: 'AI figures' },
    fields: [
        { name: 'alt', type: 'text', required: true },
        { name: 'caption', type: 'text' },
        {
            name: 'turns',
            type: 'json',
            required: true,
            validate: (value) =>
                (Array.isArray(value) && value.length > 0) || 'Generate at least one image.',
            admin: {
                components: { Field: '/components/ai-figure/GeneratorField#GeneratorField' },
            },
        },
        // Unsent instruction text; a real field so it persists with drafts like alt and caption.
        { name: 'draft', type: 'textarea', admin: { hidden: true } },
    ],
}
