import type { Field } from 'payload'

import { findDefaultShapeLanguageId } from '@/lib/ai-figure/shape-languages'

/** Fields of one figure in the library. */
export const figureFields = (): Field[] => [
    {
        name: 'title',
        type: 'text',
        admin: { description: 'Used to find this figure again.' },
    },
    { name: 'alt', type: 'text', required: true },
    {
        // Chosen in the generator; a real field so it persists and is sent with every revision.
        name: 'shapeLanguage',
        type: 'relationship',
        relationTo: 'shape-languages',
        defaultValue: ({ req }) => findDefaultShapeLanguageId(req.payload),
        admin: { hidden: true },
    },
    {
        name: 'turns',
        type: 'json',
        required: true,
        validate: (value: unknown) =>
            (Array.isArray(value) && value.length > 0) || 'Generate at least one image.',
        admin: {
            components: { Field: '/components/ai-figure/GeneratorField#GeneratorField' },
        },
    },
    // Unsent instruction text; a real field so it persists with drafts like alt.
    { name: 'draft', type: 'textarea', admin: { hidden: true } },
]
