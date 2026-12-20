import type { Block } from 'payload'

import { figureFields } from './figureFields'

const isOwn = (_data: unknown, siblingData: { figure?: unknown } | undefined) => !siblingData?.figure

export const AiFigure: Block = {
    slug: 'aiFigure',
    labels: { singular: 'AI figure', plural: 'AI figures' },
    admin: { components: { Label: '/components/ai-figure/BlockLabel#BlockLabel' } },
    fields: [
        {
            // Set when this block links to a shared figure instead of holding its own.
            name: 'figure',
            type: 'relationship',
            relationTo: 'ai-figures',
            admin: { components: { Field: '/components/ai-figure/FigurePicker#FigurePicker' } },
        },
        ...figureFields(isOwn),
    ],
}
