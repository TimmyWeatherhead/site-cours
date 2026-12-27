/** Writes in the page the version of the publication built with it (shownVersion.ts). */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { readPublication } from 'nouveautes/publication'
import type { HtmlTagDescriptor, Plugin } from 'vite'
import { CONTENT_FOLDER } from '../../../catalog/application/contentDocuments.ts'
import { SHOWN_VERSION_META } from '../../application/shownVersion.ts'
import { PUBLICATION_FILE } from '../../domain/sitePublication.ts'

export function shownVersionTags(publicationFile: string | undefined): HtmlTagDescriptor[] {
  if (publicationFile === undefined) return []
  const publication = readPublication(JSON.parse(publicationFile))
  if (publication === undefined) throw new Error(`${PUBLICATION_FILE} is not a publication`)
  const attrs = { name: SHOWN_VERSION_META, content: String(publication.version) }
  return [{ tag: 'meta', attrs, injectTo: 'head' }]
}

export function shownVersionTag(): Plugin {
  let file = ''
  return {
    name: 'shown-version-tag',
    configResolved(config) {
      file = resolve(config.publicDir, CONTENT_FOLDER, PUBLICATION_FILE)
    },
    // Without its content (npm run build-only alone), the site announces nothing.
    transformIndexHtml: async () =>
      shownVersionTags(await readFile(file, 'utf8').catch(() => undefined)),
  }
}
