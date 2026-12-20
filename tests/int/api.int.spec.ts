import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('API', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('fetches users', async () => {
    const users = await payload.find({
      collection: 'users',
    })
    expect(users).toBeDefined()
  })

  it('tracks post links and only allows rollback for single-link figures', async () => {
    const turn = (id: string) => ({ id, instruction: id, svg: '<svg/>' })
    const figure = await payload.create({
      collection: 'ai-figures',
      data: { alt: 'test', turns: [turn('a'), turn('b'), turn('c')] },
    })
    const block = {
      type: 'block',
      version: 2,
      format: '',
      fields: { blockType: 'aiFigure', figure: figure.id },
    }
    const content = {
      root: { type: 'root', version: 1, format: '', indent: 0, direction: 'ltr', children: [block] },
    }
    const makePost = (title: string) =>
      payload.create({ collection: 'posts', draft: true, data: { title, content } as never })

    const first = await makePost('link test one')
    try {
      let doc = await payload.findByID({ collection: 'ai-figures', id: figure.id, depth: 0 })
      expect(doc.usedBy).toEqual([first.id])

      await payload.update({ collection: 'ai-figures', id: figure.id, data: { turns: [turn('a'), turn('b')] } })

      const second = await makePost('link test two')
      try {
        doc = await payload.findByID({ collection: 'ai-figures', id: figure.id, depth: 0 })
        expect(doc.usedBy).toHaveLength(2)
        await expect(
          payload.update({ collection: 'ai-figures', id: figure.id, data: { turns: [turn('a')] } }),
        ).rejects.toThrow()
      } finally {
        await payload.delete({ collection: 'posts', id: second.id })
      }

      doc = await payload.findByID({ collection: 'ai-figures', id: figure.id, depth: 0 })
      expect(doc.usedBy).toEqual([first.id])
    } finally {
      await payload.delete({ collection: 'posts', id: first.id })
      await payload.delete({ collection: 'ai-figures', id: figure.id })
    }
  })
})
