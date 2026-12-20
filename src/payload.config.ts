import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { AiFigures } from './collections/AiFigures'
import { ShapeLanguages } from './collections/ShapeLanguages'
import { ensureDefaultShapeLanguage } from './lib/ai-figure/shape-languages'
import { generateFigure } from './endpoints/generate-figure'
import { searchFigures } from './endpoints/figure-library'
import { reviseShapeLanguage } from './endpoints/revise-shape-language'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Posts, AiFigures, ShapeLanguages],
  onInit: async (payload) => {
    await ensureDefaultShapeLanguage(payload)
  },
  endpoints: [generateFigure, searchFigures, reviseShapeLanguage],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [],
})
