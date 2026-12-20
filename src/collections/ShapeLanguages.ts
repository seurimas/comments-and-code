import { APIError, type CollectionBeforeDeleteHook, type CollectionConfig } from 'payload'

// New figures fall back to the default, so it must always exist.
const keepDefault: CollectionBeforeDeleteHook = async ({ id, req }) => {
    const doc = await req.payload.findByID({ collection: 'shape-languages', id, depth: 0, req })
    if (doc.isDefault) throw new APIError('The default shape language cannot be deleted.', 400)
}

export const ShapeLanguages: CollectionConfig = {
    slug: 'shape-languages',
    labels: { singular: 'Shape language', plural: 'Shape languages' },
    admin: { useAsTitle: 'name', defaultColumns: ['name', 'isDefault', 'updatedAt'] },
    access: { read: () => true },
    hooks: { beforeDelete: [keepDefault] },
    fields: [
        { name: 'name', type: 'text', required: true },
        {
            name: 'isDefault',
            type: 'checkbox',
            defaultValue: false,
            admin: { position: 'sidebar', description: 'Used for figures created without a basis.' },
        },
        {
            name: 'entries',
            type: 'json',
            defaultValue: [],
            validate: (value: unknown) => {
                if (value == null) return true
                if (!Array.isArray(value)) return 'Entries must be a list.'
                const keys = value.map((entry) => (typeof entry?.key === 'string' ? entry.key.trim() : ''))
                if (keys.some((key) => !key)) return 'Every entry needs a key.'
                return new Set(keys).size === keys.length || 'Keys must be unique.'
            },
            admin: {
                description: 'Free-form key/value pairs included in every figure revision prompt.',
                components: { Field: '/components/ai-figure/ShapeLanguageEditor#ShapeLanguageEditor' },
            },
        },
    ],
}
