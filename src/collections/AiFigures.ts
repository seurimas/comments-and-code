import type { CollectionConfig } from 'payload'

import { figureFields } from '@/blocks/figureFields'

// Figures shared by reference across posts.
export const AiFigures: CollectionConfig = {
    slug: 'ai-figures',
    labels: { singular: 'AI figure', plural: 'AI figures' },
    admin: { useAsTitle: 'title', defaultColumns: ['title', 'alt', 'updatedAt'] },
    access: { read: () => true },
    fields: figureFields(),
}
