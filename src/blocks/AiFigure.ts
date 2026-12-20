import type { Block } from 'payload'

export const AiFigure: Block = {
    slug: 'aiFigure',
    labels: { singular: 'AI figure', plural: 'AI figures' },
    admin: { components: { Label: '/components/ai-figure/BlockLabel#BlockLabel' } },
    fields: [
        {
            name: 'figure',
            type: 'relationship',
            relationTo: 'ai-figures',
            required: true,
            admin: { components: { Field: '/components/ai-figure/FigurePicker#FigurePicker' } },
        },
        // Edited from the picker; applies to this placement only.
        { name: 'caption', type: 'text', admin: { hidden: true } },
    ],
}
