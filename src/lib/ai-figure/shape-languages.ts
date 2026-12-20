import type { Payload } from 'payload'

export const DEFAULT_SHAPE_LANGUAGE_NAME = 'Default Shape Language'

export async function findDefaultShapeLanguageId(payload: Payload) {
    const { docs } = await payload.find({
        collection: 'shape-languages',
        depth: 0,
        limit: 1,
        sort: 'createdAt',
        where: { isDefault: { equals: true } },
    })
    return docs[0]?.id
}

export async function ensureDefaultShapeLanguage(payload: Payload) {
    if ((await findDefaultShapeLanguageId(payload)) !== undefined) return
    await payload.create({
        collection: 'shape-languages',
        data: { name: DEFAULT_SHAPE_LANGUAGE_NAME, isDefault: true, entries: [] },
    })
}
