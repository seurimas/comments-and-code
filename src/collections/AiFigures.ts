import { ValidationError, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload'

import { figureFields } from '@/blocks/figureFields'

// History can only be shortened while a single post depends on it.
const guardRollback: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
    if (operation !== 'update' || !Array.isArray(data.turns) || !Array.isArray(originalDoc?.turns)) return data

    const links = Array.isArray(originalDoc.usedBy) ? originalDoc.usedBy.length : 0
    if (data.turns.length < originalDoc.turns.length && links > 1) {
        throw new ValidationError({
            req,
            errors: [{ path: 'turns', message: 'This figure is linked from several posts, so its history cannot be rolled back.' }],
        })
    }
    return data
}

// Every figure lives here; posts only link to it.
export const AiFigures: CollectionConfig = {
    slug: 'ai-figures',
    labels: { singular: 'AI figure', plural: 'AI figures' },
    admin: { useAsTitle: 'title', defaultColumns: ['title', 'alt', 'updatedAt'] },
    access: { read: () => true },
    hooks: { beforeChange: [guardRollback] },
    fields: [
        ...figureFields(),
        {
            // Maintained by the posts' hooks; see syncFigureLinks.
            name: 'usedBy',
            type: 'relationship',
            relationTo: 'posts',
            hasMany: true,
            access: { create: () => false, update: () => false },
            admin: { position: 'sidebar', readOnly: true, description: 'Posts that link to this figure.' },
        },
    ],
}
