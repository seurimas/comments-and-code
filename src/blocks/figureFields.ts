import type { Field } from 'payload'

/** Fields of one figure in the library. */
export const figureFields = (): Field[] => [
    {
        name: 'title',
        type: 'text',
        admin: { description: 'Used to find this figure again.' },
    },
    { name: 'alt', type: 'text', required: true },
    { name: 'caption', type: 'text' },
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
    // Unsent instruction text; a real field so it persists with drafts like alt and caption.
    { name: 'draft', type: 'textarea', admin: { hidden: true } },
]
