import type { Condition, Field } from 'payload'

/** Fields of one figure, shared by the post block and the figure library; `condition` hides them while the block is linked. */
export const figureFields = (condition?: Condition): Field[] => [
    {
        name: 'title',
        type: 'text',
        admin: { condition, description: 'Used to find this figure again.' },
    },
    { name: 'alt', type: 'text', required: true, admin: { condition } },
    { name: 'caption', type: 'text', admin: { condition } },
    {
        name: 'turns',
        type: 'json',
        required: true,
        validate: (value: unknown) =>
            (Array.isArray(value) && value.length > 0) || 'Generate at least one image.',
        admin: {
            condition,
            components: { Field: '/components/ai-figure/GeneratorField#GeneratorField' },
        },
    },
    // Unsent instruction text; a real field so it persists with drafts like alt and caption.
    { name: 'draft', type: 'textarea', admin: { hidden: true } },
]
